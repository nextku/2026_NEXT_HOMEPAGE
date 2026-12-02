import { useCallback, useState, useSyncExternalStore } from "react";

import { useDemoday } from "lib/demoday/context";
import { DELIVERABLE_MAX_BYTES, DELIVERABLE_MAX_TEXT } from "lib/demoday/resumable";
import type { DemodayStore } from "lib/demoday/store";
import type { Deliverable, Submission } from "lib/demoday/types";

/**
 * 제출 파일을 다루는 셈과 동작.
 *
 * 올리기 전에 걸러내는 규칙과 받는 동작을 한곳에 둔다. 팀 화면과 운영진 표가
 * 같은 것을 쓴다.
 */

/**
 * 보관함이 받는 크기(200MB)와 그것을 적는 말("200MB").
 *
 * 숫자는 lib/demoday/resumable.ts 한 곳에 있다. 화면의 안내, 고를 때의 거절, 서버가
 * 거절했을 때의 문장이 모두 거기서 나온다 - 한 곳만 고쳐져 서로 다른 한도를 말하는
 * 일이 없게. DB 의 demoday-deliverables 설정(0035)과 같아야 한다.
 */
export const MAX_BYTES = DELIVERABLE_MAX_BYTES;
export const MAX_TEXT = DELIVERABLE_MAX_TEXT;

/** "logo.final.SVG" → "svg". 확장자가 없으면 빈 문자열. */
export function extOf(name: string) {
  const at = name.lastIndexOf(".");
  // 점으로 시작하는 이름(.gitignore)은 확장자가 아니다.
  return at > 0 ? name.slice(at + 1).toLowerCase() : "";
}

/** 184KB · 2.3MB. 소수는 MB 에서만 한 자리. */
export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

/**
 * 받침에 맞춰 "은" 이나 "는" 을 붙인다. 제출물 이름은 운영진이 정하는 값이라
 * 미리 알 수 없다. "팀 로고은(는)" 처럼 적으면 기계가 쓴 문장이 된다.
 */
export function topic(word: string) {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  const hangul = code >= 0xac00 && code <= 0xd7a3;
  // 한글이 아니면(영문, 숫자) 받침을 알 수 없다. 더 흔한 쪽인 "는" 으로 둔다.
  return `${word}${hangul && (code - 0xac00) % 28 !== 0 ? "은" : "는"}`;
}

/** "SVG · PNG · AI · PDF". 받는 형식을 가리지 않으면 빈 문자열. */
export const formatsOf = (d: Pick<Deliverable, "accept">) =>
  d.accept.map((e) => e.toUpperCase()).join(" · ");

/**
 * 올려도 되는 파일인가. 안 되면 이유를 문장으로 돌려준다.
 *
 * 서버에 보내기 전에 여기서 거른다. 큰 파일을 다 올린 뒤에 "형식이 틀렸습니다" 를
 * 듣게 하지 않으려는 것이다. 이유는 무엇이 틀렸고 무엇이면 되는지까지 말한다.
 */
export function checkFile(file: File, deliverable: Deliverable): string | null {
  if (file.size === 0) return "내용이 없는 파일입니다(0B). 다른 파일을 골라 주세요.";

  const ext = extOf(file.name);
  const accept = deliverable.accept.map((e) => e.toLowerCase());
  if (accept.length > 0 && !accept.includes(ext)) {
    const got = ext ? `.${ext} 파일은` : "확장자가 없는 파일은";
    return `${got} 받지 않습니다. ${topic(deliverable.title)} ${accept
      .map((e) => e.toUpperCase())
      .join(", ")} 파일로 올려 주세요.`;
  }

  if (file.size > MAX_BYTES) {
    return `파일이 ${fmtSize(file.size)}입니다. ${MAX_TEXT} 까지 올릴 수 있습니다.`;
  }
  return null;
}

/* ─── 올리는 중인 것 ───────────────────────────────────────────────────── */

/**
 * 올리기는 화면이 아니라 여기에 산다.
 *
 * 200MB 는 몇 분이 걸린다. 그동안 사람은 트래커 탭으로 가서 글을 쓴다. 올리기가
 * 제출 칸(컴포넌트)에 묶여 있으면 탭을 옮기는 순간 진행 표시가 사라지고, 돌아와서
 * 같은 파일을 한 번 더 올리게 된다. 그래서 올리는 중인 것은 칸의 자리(팀 · 제출물)를
 * 이름으로 여기 적어 두고, 칸은 그것을 읽어 그린다. 다른 화면에 다녀와도 그대로다.
 */
export type Upload = {
  file: File;
  note: string;
  /** 서버가 받은 만큼. 아직 한 번도 듣지 못했으면 null(작은 파일은 끝날 때까지 모른다). */
  sent: number | null;
  total: number;
  /** sending: 올리는 중. failed: 멈췄다. 고른 파일은 남아 있어서 다시 올릴 수 있다. */
  status: "sending" | "failed";
  error: string;
};

type Entry = { state: Upload; control: AbortController };

const uploads = new Map<string, Entry>();
const watchers = new Set<() => void>();
const emit = () => watchers.forEach((fn) => fn());

export const slotKey = (teamId: string, deliverableId: string) => `${teamId}/${deliverableId}`;

/*
   올리는 중에 창을 닫거나 새로 고치면 올리던 것이 끊긴다. 그때만 한 번 묻는다.
   올리는 것이 하나도 없을 때는 걸어 두지 않는다 - 늘 묻는 창은 아무도 읽지 않는다.
*/
let holding = 0;
const warn = (e: BeforeUnloadEvent) => {
  e.preventDefault();
  e.returnValue = "";
};
function hold() {
  if (holding === 0) window.addEventListener("beforeunload", warn);
  holding += 1;
}
function release() {
  holding = Math.max(0, holding - 1);
  if (holding === 0) window.removeEventListener("beforeunload", warn);
}

/** 올리기를 시작한다. 같은 칸에서 이미 올리는 중이면 아무것도 하지 않는다. */
export function startUpload(
  store: DemodayStore,
  input: {
    teamId: string;
    deliverableId: string;
    file: File;
    note: string;
    onAdded: (submission: Submission) => void;
  },
) {
  const key = slotKey(input.teamId, input.deliverableId);
  if (uploads.get(key)?.state.status === "sending") return;

  const control = new AbortController();
  const before = uploads.get(key)?.state;
  // 멈췄던 것을 다시 올릴 때는 멈춘 자리의 숫자를 그대로 둔다. 0 으로 돌아갔다가 뛰면 처음부터 다시 보내는 줄 안다.
  const sentBefore = before && before.file === input.file ? before.sent : null;
  const set = (state: Upload) => {
    uploads.set(key, { state, control });
    emit();
  };
  set({
    file: input.file,
    note: input.note,
    sent: sentBefore,
    total: input.file.size,
    status: "sending",
    error: "",
  });

  // 진행 소식은 1초에 열 번까지만 그린다. 조각이 갈 때마다 수십 번씩 온다.
  let last = 0;
  const onProgress = (sent: number, total: number) => {
    const now = Date.now();
    if (sent < total && now - last < 100) return;
    last = now;
    const current = uploads.get(key);
    if (!current || current.control !== control) return;
    set({ ...current.state, sent, total });
  };

  hold();
  store
    .addSubmission({
      deliverableId: input.deliverableId,
      teamId: input.teamId,
      file: input.file,
      note: input.note.trim() || undefined,
      onProgress,
      signal: control.signal,
    })
    .then((added) => {
      if (uploads.get(key)?.control === control) uploads.delete(key);
      finished.set(key, Date.now());
      input.onAdded(added);
      emit();
    })
    .catch((e: unknown) => {
      const current = uploads.get(key);
      if (!current || current.control !== control) return;
      if (control.signal.aborted) {
        // 그만둔 것은 실패가 아니다. 흔적을 남기지 않는다.
        uploads.delete(key);
      } else {
        uploads.set(key, {
          control,
          state: {
            ...current.state,
            status: "failed",
            // 고른 파일은 그대로 둔다. 다시 고르지 않고 바로 다시 올릴 수 있게.
            error: e instanceof Error ? e.message : "파일을 올리지 못했습니다.",
          },
        });
      }
      emit();
    })
    .finally(release);
}

/** 올리는 중이면 그만두고, 멈춘 것이면 치운다. 고른 파일을 돌려준다(칸이 다시 보여줄 수 있게). */
export function dropUpload(teamId: string, deliverableId: string) {
  const key = slotKey(teamId, deliverableId);
  const entry = uploads.get(key);
  if (!entry) return null;
  if (entry.state.status === "sending") entry.control.abort();
  uploads.delete(key);
  emit();
  return { file: entry.state.file, note: entry.state.note };
}

/** 방금 끝난 올리기. "올렸습니다" 를 한 번 말하는 데 쓴다. */
const finished = new Map<string, number>();

const subscribe = (fn: () => void) => {
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
  };
};

/** 이 칸에서 올리는 중이거나 멈춘 것. 없으면 null. */
export function useUpload(teamId: string, deliverableId: string): Upload | null {
  const key = slotKey(teamId, deliverableId);
  return useSyncExternalStore(
    subscribe,
    () => uploads.get(key)?.state ?? null,
    () => null,
  );
}

/** 이 칸의 올리기가 마지막으로 끝난 때(ms). 끝난 적이 없으면 0. */
export function useFinishedAt(teamId: string, deliverableId: string): number {
  const key = slotKey(teamId, deliverableId);
  return useSyncExternalStore(
    subscribe,
    () => finished.get(key) ?? 0,
    () => 0,
  );
}

/**
 * 파일 받기.
 *
 * 보관함이 비공개라 주소를 미리 만들어 둘 수 없다(몇 분 뒤에 끊어진다). 누르는
 * 순간에 주소를 받아 바로 연다. 어느 파일을 받는 중인지, 어느 파일에서
 * 실패했는지를 함께 돌려줘서 그 줄 옆에 표시하게 한다.
 */
export function useDownload() {
  const { store } = useDemoday();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);

  const download = useCallback(
    async (submission: Submission) => {
      setBusy(submission.id);
      setFailed(null);
      try {
        const url = await store.submissionUrl(submission);
        // 새 창을 여는 것이 아니라 링크를 누른 것으로 한다. 팝업 차단에 걸리지 않는다.
        const a = document.createElement("a");
        a.href = url;
        a.download = submission.fileName;
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) {
        setFailed({
          id: submission.id,
          message: e instanceof Error ? e.message : "받을 주소를 만들지 못했습니다.",
        });
      } finally {
        setBusy(null);
      }
    },
    [store],
  );

  return { download, busy, failed };
}

/* ─── 팀 로고 묶음 ────────────────────────────────────────────────────── */

/**
 * 팀 로고는 세 가지로 받는다: 심볼, 워드마크, 조합형(0031).
 *
 * DB 에서는 제출물 세 줄이지만 화면에서는 "팀 로고" 한 묶음이다. key 가 "logo"
 * 이거나 "logo-" 로 시작하는 줄을 묶는다. 0031 을 적용하기 전에는 "logo" 한 줄만
 * 있고, 그때는 묶음에 칸이 하나뿐이다. 어느 쪽에서도 같은 코드가 돈다.
 */
export const isLogo = (d: Pick<Deliverable, "key">) => d.key === "logo" || d.key.startsWith("logo-");

const LOGO_SLOTS: Record<string, { label: string; about: string }> = {
  "logo-symbol": {
    label: "심볼",
    about: "글자 없이 그림만 있는 로고입니다. 명찰과 발표 화면의 팀 표시처럼 작은 자리에 씁니다.",
  },
  "logo-wordmark": {
    label: "워드마크",
    about: "서비스 이름을 글자로만 쓴 로고입니다. 현수막과 안내물처럼 가로로 긴 자리에 씁니다.",
  },
  logo: {
    label: "조합형",
    about: "심볼과 워드마크를 함께 놓은 로고입니다. 부스와 발표 자료 표지에 씁니다.",
  },
};

export type DeliverGroup = { key: string; title: string; items: Deliverable[] };

/** 제출물을 화면에 놓는 묶음으로 바꾼다. 받은 순서(sort_order)를 지킨다. */
export function groupDeliverables(list: Deliverable[]): DeliverGroup[] {
  const groups: DeliverGroup[] = [];
  for (const d of list) {
    const logo = isLogo(d);
    const found = logo ? groups.find((g) => g.key === "logo") : undefined;
    if (found) found.items.push(d);
    else groups.push({ key: logo ? "logo" : d.key, title: logo ? "팀 로고" : d.title, items: [d] });
  }
  return groups;
}

/**
 * 로고 칸의 이름과 한 줄 설명.
 *
 * 설명은 DB 에 적힌 것이 먼저다(운영진이 고칠 수 있다). 묶음에 칸이 하나뿐이면
 * (0031 적용 전) 형태를 가리지 않는 "로고 파일" 로 부른다.
 */
export function slotOf(d: Deliverable, alone: boolean) {
  if (alone) return { label: "로고 파일", about: d.description ?? "" };
  const known = LOGO_SLOTS[d.key];
  return {
    label: known?.label ?? d.title.replace(/^팀 로고\s*·\s*/, ""),
    about: d.description || known?.about || "",
  };
}

/** 화면 안에서 그 묶음으로 가는 닻. 개요의 제출물 줄이 여기로 보낸다. */
export const anchorOf = (group: Pick<DeliverGroup, "key">) => `deliver-${group.key}`;
