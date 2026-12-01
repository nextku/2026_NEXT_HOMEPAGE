import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from "y-protocols/awareness";
import * as Y from "yjs";

/**
 * 여럿이 한 글을 동시에 고치는 세션.
 *
 * 글은 Yjs 문서 하나다. 누가 무엇을 고치든 "변경분" 이 생기고, 변경분은 어떤
 * 순서로 몇 번을 받아도 같은 결과로 합쳐진다. 그래서 두 사람이 같은 문단을
 * 동시에 고쳐도 한쪽이 덮이지 않는다.
 *
 * 변경분은 두 길로 나간다.
 *
 *   저장(persist)   DB 에 적는다. 이것이 원본이다.
 *   방송(send)      지금 같이 보고 있는 사람에게 바로 보낸다.
 *
 * 방송은 가다가 없어질 수 있다(Supabase Realtime 은 전달을 보장하지 않는다).
 * 그래서 방송만 믿지 않고, 주기적으로 저장된 것을 다시 읽어 빠진 것을 메운다.
 * 최악의 경우에도 상대의 글이 조금 늦게 보일 뿐 사라지지는 않는다.
 *
 * 어디에 저장하고 어떻게 방송할지는 Transport 가 정한다. 실제 것은 Supabase,
 * 미리보기 것은 브라우저 탭 사이의 채널이다.
 */

export type Wire =
  | { t: "update"; d: Uint8Array }
  | { t: "awareness"; d: Uint8Array }
  /** 방금 들어왔다. 내가 가진 것은 여기까지다(상태 벡터). */
  | { t: "hello"; sv: Uint8Array }
  /** hello 에 대한 답. 네게 없는 것만 추려 보낸다. */
  | { t: "state"; d: Uint8Array };

export interface Transport {
  /** 저장된 것을 전부 읽는다. 뭉친 것이 있으면 그것이 맨 앞이다. */
  load(): Promise<Uint8Array[]>;
  /** 변경분을 저장한다. 실패하면 던진다. */
  persist(update: Uint8Array): Promise<void>;
  /** 마지막으로 읽은 뒤에 저장된 것. 방송에서 빠진 것을 메운다. */
  catchUp(): Promise<Uint8Array[]>;
  /** 쌓인 변경분을 한 덩어리로 뭉친다. 열 때 오래 걸리지 않게 하려는 것이라 없어도 된다. */
  compact?(state: Uint8Array): Promise<void>;
  connect(onMessage: (m: Wire) => void, onOnline: (online: boolean) => void): void;
  send(m: Wire): void;
  close(): void;
  /** 커서 위치를 얼마나 자주 보낼지(ms). 방송 한도가 빡빡할수록 크게 잡는다. */
  awarenessEvery: number;
}

export type SaveState =
  | { kind: "saved"; at: Date | null }
  | { kind: "saving" }
  | { kind: "offline" };

export type Peer = { clientId: number; id: string; name: string; color: string };

export type Who = { id: string; name: string; color: string };

const REMOTE = "remote";

/** 사람마다 늘 같은 색. 주황은 쓰지 않는다(주된 행동의 색이다). */
const COLORS = ["#2F6BFF", "#7A4DFF", "#D6338A", "#0E9F6E", "#0B91A8", "#E0453A", "#5E7F1C", "#55606E"];

export function colorOf(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

export class DocSession {
  readonly doc = new Y.Doc();
  readonly awareness = new Awareness(this.doc);

  ready = false;
  save: SaveState = { kind: "saved", at: null };

  private pending: Uint8Array[] = [];
  /** 저장에 실패해 다시 보내야 하는 것. */
  private unsaved: Uint8Array[] = [];
  private flushTimer: number | null = null;
  private awarenessTimer: number | null = null;
  private awarenessDirty = new Set<number>();
  private catchUpTimer: number | null = null;
  private listeners = new Set<() => void>();
  private closed = false;

  constructor(private transport: Transport, readonly me: Who) {
    this.awareness.setLocalStateField("user", me);

    this.doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin === REMOTE) return;
      this.pending.push(update);
      this.setSave({ kind: "saving" });
      // 글쇠마다 보내지 않는다. 잠깐 모았다가 한 덩어리로 보낸다.
      if (this.flushTimer === null) {
        this.flushTimer = window.setTimeout(() => void this.flush(), 400);
      }
    });

    this.awareness.on(
      "update",
      (
        { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
        origin: unknown,
      ) => {
        this.emit();
        if (origin === REMOTE) return;
        [...added, ...updated, ...removed].forEach((id) => this.awarenessDirty.add(id));
        if (this.awarenessTimer === null) {
          this.awarenessTimer = window.setTimeout(() => {
            this.awarenessTimer = null;
            const ids = Array.from(this.awarenessDirty);
            this.awarenessDirty.clear();
            if (ids.length) {
              this.transport.send({ t: "awareness", d: encodeAwarenessUpdate(this.awareness, ids) });
            }
          }, this.transport.awarenessEvery);
        }
      },
    );
  }

  /** 저장된 글을 읽고, 같이 보는 사람들과 맞춘다. */
  async start() {
    const stored = await this.transport.load();
    if (this.closed) return;
    this.doc.transact(() => {
      stored.forEach((u) => Y.applyUpdate(this.doc, u, REMOTE));
    }, REMOTE);
    // 방금 읽은 것만 담긴 지금이 뭉치기에 안전한 때다. 내 변경분은 아직 없다.
    if (stored.length > 1) void this.transport.compact?.(Y.encodeStateAsUpdate(this.doc));

    this.transport.connect(
      (m) => this.receive(m),
      (online) => {
        if (online) {
          // 다시 붙었다. 끊긴 동안 놓친 것을 묻고, 못 보낸 것을 보낸다.
          this.transport.send({ t: "hello", sv: Y.encodeStateVector(this.doc) });
          void this.repair();
          void this.flush();
        } else if (this.pending.length || this.unsaved.length) {
          this.setSave({ kind: "offline" });
        }
      },
    );
    this.transport.send({ t: "hello", sv: Y.encodeStateVector(this.doc) });

    this.catchUpTimer = window.setInterval(() => void this.repair(), 25000);
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("pagehide", this.onHide);

    this.ready = true;
    this.emit();
  }

  private receive(m: Wire) {
    if (this.closed) return;
    if (m.t === "update" || m.t === "state") {
      Y.applyUpdate(this.doc, m.d, REMOTE);
    } else if (m.t === "awareness") {
      applyAwarenessUpdate(this.awareness, m.d, REMOTE);
    } else if (m.t === "hello") {
      // 여럿이 동시에 답하면 같은 내용이 사람 수만큼 간다. 조금씩 어긋나게 답한다.
      const sv = m.sv;
      window.setTimeout(
        () => {
          if (this.closed) return;
          this.transport.send({ t: "state", d: Y.encodeStateAsUpdate(this.doc, sv) });
          this.transport.send({
            t: "awareness",
            d: encodeAwarenessUpdate(this.awareness, [this.doc.clientID]),
          });
        },
        Math.random() * 140,
      );
    }
  }

  private async flush() {
    this.flushTimer = null;
    if (this.pending.length === 0 && this.unsaved.length === 0) return;

    const fresh = this.pending.length ? Y.mergeUpdates(this.pending) : null;
    this.pending = [];
    if (fresh) this.transport.send({ t: "update", d: fresh });

    const batch = [...this.unsaved, ...(fresh ? [fresh] : [])];
    this.unsaved = [];
    const merged = batch.length === 1 ? batch[0] : Y.mergeUpdates(batch);

    try {
      await this.transport.persist(merged);
      if (this.pending.length === 0 && this.unsaved.length === 0) {
        this.setSave({ kind: "saved", at: new Date() });
      }
    } catch {
      // 못 저장한 것은 쥐고 있다가 다시 보낸다. 버리면 그 글은 내 화면에만 남는다.
      this.unsaved.push(merged);
      this.setSave({ kind: "offline" });
      if (this.flushTimer === null && !this.closed) {
        this.flushTimer = window.setTimeout(() => void this.flush(), 5000);
      }
    }
  }

  /** 방송에서 빠진 것을 저장된 것으로 메운다. */
  private async repair() {
    if (this.closed) return;
    try {
      const missed = await this.transport.catchUp();
      missed.forEach((u) => Y.applyUpdate(this.doc, u, REMOTE));
    } catch {
      /* 다음 차례에 다시 본다 */
    }
  }

  private onVisibility = () => {
    if (document.visibilityState === "visible") void this.repair();
    else void this.flush();
  };

  private onHide = () => {
    // 탭을 닫는 순간. 쥐고 있던 것을 내보내고, 내 커서를 남의 화면에서 지운다.
    void this.flush();
    removeAwarenessStates(this.awareness, [this.doc.clientID], "leave");
  };

  /** 지금 같이 보고 있는 사람들(나는 뺀다). 같은 사람이 탭을 둘 열어도 한 번만. */
  get peers(): Peer[] {
    const seen = new Set<string>();
    const out: Peer[] = [];
    this.awareness.getStates().forEach((state, clientId) => {
      const user = (state as { user?: Who }).user;
      if (!user || clientId === this.doc.clientID || user.id === this.me.id) return;
      if (seen.has(user.id)) return;
      seen.add(user.id);
      out.push({ clientId, ...user });
    });
    return out;
  }

  /** 아직 내보내지 못한 것이 있는가. 떠나기 전에 묻는다. */
  get dirty() {
    return this.pending.length > 0 || this.unsaved.length > 0;
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private setSave(next: SaveState) {
    this.save = next;
    this.emit();
  }

  private version = 0;
  /** useSyncExternalStore 가 바뀐 것을 알아보게 하는 번호. */
  get snapshot() {
    return this.version;
  }
  private emit() {
    this.version += 1;
    this.listeners.forEach((fn) => fn());
  }

  destroy() {
    if (this.closed) return;
    void this.flush();
    this.closed = true;
    if (this.catchUpTimer !== null) window.clearInterval(this.catchUpTimer);
    if (this.awarenessTimer !== null) window.clearTimeout(this.awarenessTimer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("pagehide", this.onHide);
    removeAwarenessStates(this.awareness, [this.doc.clientID], "leave");
    this.transport.send({
      t: "awareness",
      d: encodeAwarenessUpdate(this.awareness, [this.doc.clientID]),
    });
    this.transport.close();
    this.awareness.destroy();
    this.doc.destroy();
  }
}

/* ─── 미리보기용 전달 ──────────────────────────────────────────────────── */

const b64 = {
  to(u: Uint8Array) {
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) {
      s += String.fromCharCode(...Array.from(u.subarray(i, i + 0x8000)));
    }
    return btoa(s);
  },
  from(s: string) {
    const bin = atob(s);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) u[i] = bin.charCodeAt(i);
    return u;
  },
};

export { b64 };

/**
 * 같은 브라우저의 탭끼리 잇는다.
 *
 * 창을 둘 열고 한쪽에서 치면 다른 쪽에 커서와 글이 보인다. 실제 서버 없이
 * 동시 편집 화면을 확인하려고 둔다. 저장은 localStorage 에 한다.
 */
export function previewTransport(reportId: string): Transport {
  const key = `dd-doc:${reportId}`;
  const channel = new BroadcastChannel(key);

  return {
    awarenessEvery: 60,

    async load() {
      const raw = window.localStorage.getItem(key);
      return raw ? [b64.from(raw)] : [];
    },

    async persist(update) {
      const raw = window.localStorage.getItem(key);
      const merged = raw ? Y.mergeUpdates([b64.from(raw), update]) : update;
      window.localStorage.setItem(key, b64.to(merged));
    },

    async catchUp() {
      const raw = window.localStorage.getItem(key);
      return raw ? [b64.from(raw)] : [];
    },

    connect(onMessage, onOnline) {
      channel.onmessage = (e) => onMessage(e.data as Wire);
      window.addEventListener("online", () => onOnline(true));
      window.addEventListener("offline", () => onOnline(false));
    },

    send(m) {
      try {
        channel.postMessage(m);
      } catch {
        /* 닫힌 뒤에 온 것은 버린다 */
      }
    },

    close() {
      channel.close();
    },
  };
}
