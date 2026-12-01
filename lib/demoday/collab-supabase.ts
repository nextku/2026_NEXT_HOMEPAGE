import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "lib/supabase/client";

import { b64, type Transport, type Wire } from "./collab";

/**
 * 함께 쓰는 글의 실제 전달 길.
 *
 *   저장   demoday_doc_updates 표에 변경분을 한 줄씩 쌓는다. 이것이 원본이다.
 *   방송   Supabase Realtime 의 비공개 채널 doc:<글 id> 로 같은 팀에게 바로 보낸다.
 *
 * 채널에 들어올 수 있는 사람과 표에 쓸 수 있는 사람은 DB 정책이 가린다
 * (0025_demoday.sql 의 demoday_can_join · demoday_can_edit_report).
 *
 * 방송은 웹소켓으로 가지만 전달이 보장되지 않는다. 그래서 세션이 주기적으로
 * catchUp 을 불러 표에서 빠진 것을 메운다.
 */

type Packed = { t: Wire["t"]; d: string };

const pack = (m: Wire): Packed => ({ t: m.t, d: b64.to(m.t === "hello" ? m.sv : m.d) });
const unpack = (p: Packed): Wire =>
  p.t === "hello" ? { t: "hello", sv: b64.from(p.d) } : { t: p.t, d: b64.from(p.d) };

export function supabaseTransport(reportId: string): Transport {
  const supabase = createClient() as unknown as SupabaseClient;
  let channel: RealtimeChannel | null = null;
  let joined = false;
  let closed = false;
  /** 여기까지 읽었다. 다음에는 이보다 큰 번호만 읽는다. */
  let cursor = 0;
  /** 내가 읽은 뭉치의 번호. 남이 다시 뭉쳤는지 이것으로 안다. */
  let snapVersion = 0;
  /** 뭉친 뒤에 읽은 변경분 번호들. 내가 뭉칠 때 지워도 되는 것은 이것뿐이다. */
  let seen: number[] = [];
  let offNetwork: (() => void) | null = null;

  const readUpdates = async () => {
    const { data, error } = await supabase
      .from("demoday_doc_updates")
      .select("id, payload")
      .eq("report_id", reportId)
      .gt("id", cursor)
      .order("id");
    if (error) throw error;
    const rows = (data ?? []) as { id: number; payload: string }[];
    for (const r of rows) {
      cursor = Math.max(cursor, r.id);
      seen.push(r.id);
    }
    return rows.map((r) => b64.from(r.payload));
  };

  /** 뭉치가 내가 아는 것보다 새것이면 읽어 온다. */
  const readSnapshot = async () => {
    const { data, error } = await supabase
      .from("demoday_doc_snapshots")
      .select("state, version")
      .eq("report_id", reportId)
      .maybeSingle();
    if (error) throw error;
    const row = data as { state: string; version: number } | null;
    if (!row || row.version === snapVersion) return [];
    snapVersion = row.version;
    return [b64.from(row.state)];
  };

  return {
    // 커서는 0.3초에 한 번. 글쇠마다 보내면 방송 한도(초당 100건)를 여섯 팀이 나눠 쓰기 빠듯하다.
    awarenessEvery: 300,

    async load() {
      const snap = await readSnapshot();
      const updates = await readUpdates();
      return [...snap, ...updates];
    },

    async persist(update) {
      const { error } = await supabase
        .from("demoday_doc_updates")
        .insert({ report_id: reportId, payload: b64.to(update) });
      if (error) throw error;
    },

    async catchUp() {
      // 남이 뭉쳤다면 내가 못 받은 변경분이 그 안으로 들어갔을 수 있다. 뭉치부터 본다.
      const snap = await readSnapshot();
      const updates = await readUpdates();
      return [...snap, ...updates];
    },

    async compact(state) {
      if (seen.length < 40) return;
      const merged = seen;
      const { data, error } = await supabase.rpc("demoday_compact_doc", {
        p_report: reportId,
        p_state: b64.to(state),
        p_merged: merged,
        p_expected: snapVersion,
      });
      // 남이 먼저 뭉쳤으면 false 가 온다. 그때는 다음 catchUp 이 새 뭉치를 읽는다.
      if (!error && data === true) {
        snapVersion = snapVersion === 0 ? 1 : snapVersion + 1;
        seen = [];
      }
    },

    connect(onMessage, onOnline) {
      const open = async () => {
        // 비공개 채널은 들어갈 때 로그인 토큰을 본다. 먼저 실어 둔다.
        await supabase.realtime.setAuth();
        if (closed) return;
        channel = supabase
          .channel(`doc:${reportId}`, { config: { private: true, broadcast: { self: false } } })
          .on("broadcast", { event: "m" }, ({ payload }) => {
            try {
              onMessage(unpack(payload as Packed));
            } catch {
              /* 깨진 것은 버린다. 빠진 것은 catchUp 이 메운다 */
            }
          })
          .subscribe((status) => {
            const now = status === "SUBSCRIBED";
            if (now !== joined) {
              joined = now;
              onOnline(now);
            }
          });
      };
      void open();

      const up = () => onOnline(joined);
      const down = () => onOnline(false);
      window.addEventListener("online", up);
      window.addEventListener("offline", down);
      offNetwork = () => {
        window.removeEventListener("online", up);
        window.removeEventListener("offline", down);
      };
    },

    send(m) {
      // 들어가기 전에 보내면 일반 요청으로 돌아가 한도만 쓴다. 들어간 뒤에만 보낸다.
      if (!channel || !joined) return;
      void channel.send({ type: "broadcast", event: "m", payload: pack(m) });
    },

    close() {
      closed = true;
      offNetwork?.();
      if (channel) void supabase.removeChannel(channel);
      channel = null;
      joined = false;
    },
  };
}
