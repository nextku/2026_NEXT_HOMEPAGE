import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "lib/supabase/client";

import {
  CHUNK_BYTES,
  DELIVERABLE_MAX_TEXT,
  UploadError,
  classify,
  uploadResumable,
  type UploadFailure,
} from "./resumable";
import { StoreError, type DemodayStore } from "./store";
import type {
  Comment,
  Deliverable,
  Evaluation,
  Here,
  MailLogEntry,
  Overview,
  Person,
  Report,
  ReportBrief,
  Round,
  Season,
  Submission,
  Team,
  TeamScore,
  Version,
} from "./types";

/**
 * 실제 저장소(Supabase).
 *
 * 누가 무엇을 읽고 쓸 수 있는지는 여기서 가리지 않는다. 전부 DB 의 정책
 * (0025_demoday.sql)이 한다. 이 파일은 표의 모양(snake_case)을 화면의 모양으로
 * 옮기고, 실패를 우리말로 바꿔 던지는 일만 한다.
 */

const SEASON = 15;

type Row = Record<string, unknown>;

let client: SupabaseClient | null = null;
const db = () => (client ??= createClient() as unknown as SupabaseClient);

function fail(message: string, cause: unknown): never {
  throw new StoreError(message, cause);
}

/** DB 가 던진 문장 가운데 우리가 쓴 것(한글)은 그대로 보여준다. 나머지는 덮는다. */
function say(error: { message?: string } | null, fallback: string) {
  const m = error?.message ?? "";
  return /[가-힣]/.test(m) ? m : fallback;
}

/*
   내 id 는 브라우저에 있는 세션에서 읽는다. getUser() 는 부를 때마다 인증 서버에
   다녀오는데(약 40ms), 화면을 열 때와 저장할 때마다 그 왕복이 앞에 붙었다.
   여기서 읽은 id 는 "어느 줄이 내 것인가" 를 고르는 데만 쓴다. 읽고 쓸 권한은
   요청에 실린 토큰을 DB 가 직접 검증하므로, 세션을 꾸며도 얻는 것이 없다.
*/
/**
 * 고친 줄이 없으면 실패다.
 *
 * 정책에 걸린 update 는 오류가 아니라 "0줄을 고침" 으로 돌아온다. 그대로 두면 화면은
 * 저장됐다고 말하는데 실제로는 아무것도 바뀌지 않는다(공개 직후에 쓰던 글, 팀에서
 * 빠진 뒤의 저장). 고친 줄을 돌려받아 비어 있으면 까닭을 말한다.
 */
function unchanged(rows: unknown, message: string) {
  if (!Array.isArray(rows) || rows.length === 0) fail(message, null);
}

async function uid() {
  const { data } = await db().auth.getSession();
  const id = data.session?.user.id;
  if (!id) fail("로그인이 필요합니다", null);
  return id!;
}

/* ─── 변경 신호 ────────────────────────────────────────────────────────── */

/*
   시즌 채널 하나에 "바뀌었다" 만 흘린다. 내용은 싣지 않는다 - 채널에는 승인된
   학회원이 모두 들어오는데, 공개 전의 글은 그 팀만 봐야 한다. 신호를 받은 쪽이
   자기 권한으로 다시 읽으면 볼 수 있는 것만 보게 된다.
*/
const watchers = new Set<() => void>();
let signal: RealtimeChannel | null = null;
let signalReady = false;

async function openSignal() {
  if (signal) return;
  const supabase = db();
  signal = supabase.channel(`demoday:${SEASON}`, {
    config: { private: true, broadcast: { self: false } },
  });
  signal.on("broadcast", { event: "changed" }, () => watchers.forEach((fn) => fn()));
  // 붙기 전에 걸어 둬야 한다. 붙을 때 이 귀가 있어야 서버가 접속 상태를 보내 준다.
  signal.on("presence", { event: "sync" }, () => {
    const next = readHere((signal?.presenceState() ?? {}) as Record<string, unknown[]>);
    if (sameHere(next, hereNow)) return;
    hereNow = next.length > 0 ? next : NOBODY;
    hereWatchers.forEach((fn) => fn());
  });
  await supabase.realtime.setAuth();
  let joinedOnce = false;
  signal.subscribe((status) => {
    signalReady = status === "SUBSCRIBED";
    if (!signalReady) return;
    // 다시 붙으면 서버는 내가 들어와 있던 것을 잊는다. 다시 알린다.
    tellHere();
    /*
       다시 붙었을 때만 읽게 한다. 끊긴 동안 놓친 것이 있을 수 있어서다.
       처음 붙을 때는 부르지 않는다 - 화면이 방금 읽은 것을 곧바로 한 번 더 읽어서,
       들어올 때마다 요청 열 개가 두 번씩 나갔다.
    */
    if (joinedOnce) watchers.forEach((fn) => fn());
    joinedOnce = true;
  });
}

function announce() {
  if (signal && signalReady) {
    void signal.send({ type: "broadcast", event: "changed", payload: {} });
  }
}

/* ─── 지금 들어와 있는 사람 ────────────────────────────────────────────── */

/*
   같은 시즌 채널의 접속 상태(presence)에 "누가 어느 글에 들어와 있다" 만 싣는다.
   채널에는 승인된 학회원이 모두 들어오므로 모두에게 보인다 - 대표가 그렇게 정했다
   (2026-12-06). 글의 내용과 커서 자리는 싣지 않는다. 그것은 팀 채널(doc:<글 id>)
   에만 흐른다.

   접속 상태는 보낸 쪽이 적은 값을 그대로 돌려준다. 서버가 "이 사람이 맞다" 고
   보증하지 않는다. 그래서 화면은 받은 번호가 그 팀의 명단에 있을 때만 그리고,
   이름과 사진은 명단에서 읽는다. 받은 글자를 화면에 그대로 쓰는 일은 없다.
*/
const NOBODY: Here[] = [];
let hereNow: Here[] = NOBODY;
const hereWatchers = new Set<() => void>();
/** 내가 들어와 있는 글. 채널이 다시 붙으면 이것을 다시 알린다. */
let hereMine: Here | null = null;
/** 서버에 알려 둔 것이 있는가. 알린 적이 없으면 내릴 것도 없다. */
let hereTold = false;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hereKey = (h: Here) => `${h.teamId}|${h.roundId}|${h.profileId}`;

function readHere(state: Record<string, unknown[]>): Here[] {
  const seen = new Set<string>();
  const out: Here[] = [];
  for (const metas of Object.values(state)) {
    if (!Array.isArray(metas)) continue;
    for (const meta of metas) {
      const m = (meta ?? {}) as { u?: unknown; t?: unknown; r?: unknown };
      if (typeof m.u !== "string" || typeof m.t !== "string" || typeof m.r !== "string") continue;
      if (!UUID.test(m.u) || !UUID.test(m.t) || !UUID.test(m.r)) continue;
      const one: Here = { profileId: m.u, teamId: m.t, roundId: m.r };
      // 같은 사람이 탭을 둘 열어도 한 번만.
      if (seen.has(hereKey(one))) continue;
      seen.add(hereKey(one));
      out.push(one);
    }
  }
  return out.sort((a, b) => (hereKey(a) < hereKey(b) ? -1 : 1));
}

function sameHere(a: Here[], b: Here[]) {
  return a.length === b.length && a.every((h, i) => hereKey(h) === hereKey(b[i]));
}

function tellHere() {
  if (!signal || !signalReady) return;
  if (hereMine) {
    hereTold = true;
    void signal.track({ u: hereMine.profileId, t: hereMine.teamId, r: hereMine.roundId });
  } else if (hereTold) {
    hereTold = false;
    void signal.untrack();
  }
}

/* ─── 표 → 화면 ────────────────────────────────────────────────────────── */

const toSeason = (r: Row): Season => ({
  season: r.season as number,
  title: r.title as string,
  concept: (r.concept as string) ?? null,
  startAt: `${r.starts_on as string}T00:00:00+09:00`,
  eventAt: r.event_at as string,
  venue: (r.venue as string) ?? null,
  remindHours: (r.remind_hours as number[]) ?? [],
  showRanking: !!r.show_ranking,
  latePenalty: Number(r.late_penalty ?? 0),
  lateEditPenalty: Number(r.late_edit_penalty ?? 0),
});

const toBrief = (r: Row): ReportBrief => ({
  id: r.id as string,
  teamId: r.team_id as string,
  roundId: r.round_id as string,
  status: r.status as ReportBrief["status"],
  submittedAt: (r.submitted_at as string) ?? null,
  started: !!r.started,
  viewCount: (r.view_count as number) ?? 0,
  lateSubmit: !!r.late_submit,
  lateEdits: Number(r.late_edits ?? 0),
  penaltyWaived: !!r.penalty_waived,
});

const toReport = (r: Row): Report => ({
  id: r.id as string,
  teamId: r.team_id as string,
  roundId: r.round_id as string,
  status: r.status as Report["status"],
  submittedAt: (r.submitted_at as string) ?? null,
  started: ((r.char_count as number) ?? 0) > 0,
  viewCount: (r.view_count as number) ?? 0,
  content: (r.content as Report["content"]) ?? {},
  excerpt: (r.excerpt as string) ?? null,
  charCount: (r.char_count as number) ?? 0,
  submittedBy: (r.submitted_by as string) ?? null,
  lastEditedBy: (r.last_edited_by as string) ?? null,
  updatedAt: r.updated_at as string,
  penaltyWaived: !!r.penalty_waived,
});

const toRound = (r: Row, evaluatorIds: string[]): Round => ({
  id: r.id as string,
  number: r.number as number,
  dueAt: r.due_at as string,
  isSelection: !!r.is_selection,
  publishMode: r.publish_mode as Round["publishMode"],
  publishedAt: (r.published_at as string) ?? null,
  publishedBy: (r.published_by as string) ?? null,
  selectedTeamId: (r.selected_team_id as string) ?? null,
  selectionNote: (r.selection_note as string) ?? null,
  evaluatorIds,
});

const toEvaluation = (r: Row): Evaluation => ({
  id: r.id as string,
  reportId: r.report_id as string,
  evaluatorId: r.evaluator_id as string,
  scores: (r.scores as Evaluation["scores"]) ?? {},
  comment: (r.comment as string) ?? "",
  status: r.status as Evaluation["status"],
  completedAt: (r.completed_at as string) ?? null,
  updatedAt: r.updated_at as string,
});

const toComment = (r: Row): Comment => ({
  id: r.id as string,
  reportId: r.report_id as string,
  parentId: (r.parent_id as string) ?? null,
  authorId: r.author_id as string,
  scope: r.scope as Comment["scope"],
  section: (r.section as Comment["section"]) ?? null,
  body: r.body as string,
  deletedAt: (r.deleted_at as string) ?? null,
  createdAt: r.created_at as string,
});

const toSubmission = (r: Row): Submission => ({
  id: r.id as string,
  deliverableId: r.deliverable_id as string,
  teamId: r.team_id as string,
  path: r.path as string,
  fileName: r.file_name as string,
  sizeBytes: Number(r.size_bytes ?? 0),
  mime: (r.mime as string) ?? null,
  note: (r.note as string) ?? null,
  uploadedBy: (r.uploaded_by as string) ?? null,
  createdAt: r.created_at as string,
});

/** "15기 대표" · "15기" 처럼 이름 앞에 붙이는 말. lib/community.ts 의 authorText 와 같은 규칙. */
function labelOf(r: Row) {
  const title = ((r.title as string) ?? "").trim();
  const at = title && r.staff_generation ? r.staff_generation : r.generation;
  const parts: string[] = [];
  if (at) parts.push(`${at}기`);
  if (title && title !== r.name) parts.push(title);
  return parts.join(" ") || null;
}

/**
 * 보관함에 놓을 파일 이름. 영문자, 숫자, 점, 줄표, 밑줄만 쓴다.
 *
 * Supabase Storage 는 경로에 한글을 받지 않는다(400 "Invalid key"). 처음에는 한글을
 * 남겨 두었고, 그래서 이름에 한글이 든 제출물은 하나도 올라가지 않았다(2026-12-02,
 * 대표가 로고를 올리다 발견). 사람이 붙인 이름은 제출 기록의 file_name 에 그대로 남고
 * 내려받을 때도 그 이름으로 받는다. 경로의 이름은 겹치지 않고 읽을 수 있으면 된다.
 *
 * 앞의 여섯 글자는 겹침을 막는 임의 문자열이다. 이름이 전부 한글이면 그것과 확장자만 남는다.
 */
export function storageName(name: string) {
  const dot = name.lastIndexOf(".");
  const ext =
    dot > 0
      ? name
          .slice(dot + 1)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
          .slice(0, 8)
      : "";
  const stem = (dot > 0 ? name.slice(0, dot) : name)
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 48);
  const id = Math.random().toString(36).slice(2, 8).padEnd(6, "0");
  return `${id}${stem ? `-${stem}` : ""}${ext ? `.${ext}` : ""}`;
}

/**
 * 알림 메일을 바로 보내게 서버를 한 번 부른다. 트래커를 낸 뒤(제출 알림), 평가를 마친
 * 뒤와 회차를 공개한 뒤(공개 알림)에 부른다.
 *
 * 무엇을 보낼지는 서버가 정한다(pages/api/demoday/mail.ts). 여기서는 "지금 한 번
 * 살펴봐 달라" 고만 한다. 실패해도 하려던 일은 이미 끝났으므로 화면에 올리지 않는다 -
 * 예약 작업이 빠진 알림을 다시 챙긴다.
 */
async function pokeMail(): Promise<{ autoSubmitted?: number } | null> {
  try {
    const { data } = await db().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;
    const res = await fetch("/api/demoday/mail", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      // 제출하자마자 창을 닫아도 요청이 끝까지 가게 한다.
      keepalive: true,
    });
    return res.ok ? ((await res.json().catch(() => null)) as { autoSubmitted?: number } | null) : null;
  } catch {
    // 조용히 넘어간다. 이유는 위에 적었다.
    return null;
  }
}

/*
   마감이 지났는데 작성 중으로 남은 글.

   마감 때 쓴 글이 있었다면 그 글은 제출된 것으로 바뀌어야 한다(자동 제출,
   0037_demoday_auto_submit.sql). 마감 시각에 맞춰 도는 것이 없어서, 그런 글이 화면에
   보이면 서버에 한 번 살펴봐 달라고 한다. 바꾸는 것은 서버다 - 여기서는 부르기만 한다.

   같은 글로는 1분에 한 번만 부른다. 마감 때 비어 있던 글은 살펴봐도 바뀌지 않는데,
   화면이 다시 읽을 때마다 부르면 끝이 없다. 영영 한 번만 부르지 않는 까닭은 이 기기의
   시계가 서버보다 빨라 마감 전에 불렀을 수 있어서다.
*/
const SETTLE_AGAIN_MS = 60_000;
const settling = new Map<string, { run: Promise<void>; at: number }>();

function settle(ids: string[]): Promise<void> {
  const now = Date.now();
  const fresh = ids.filter((id) => {
    const last = settling.get(id);
    return !last || now - last.at > SETTLE_AGAIN_MS;
  });
  if (fresh.length > 0) {
    const run = pokeMail().then((result) => {
      // 바뀐 글이 있을 때만 다시 읽게 한다. 이 화면과, 같이 보고 있는 사람들의 화면.
      if (!result?.autoSubmitted) return;
      watchers.forEach((fn) => fn());
      announce();
    });
    fresh.forEach((id) => settling.set(id, { run, at: now }));
  }
  return Promise.all(ids.map((id) => settling.get(id)?.run)).then(() => undefined);
}

/* ─── 제출물 올리기 ────────────────────────────────────────────────────── */

const DELIVERABLES = "demoday-deliverables";

/** 올리기가 왜 실패했는지를 사람이 읽을 말로. 무엇을 하면 되는지까지 적는다. */
function uploadMessage(kind: UploadFailure) {
  if (kind === "size") {
    return `저장소가 이 크기의 파일을 받지 않았습니다. 제출물은 ${DELIVERABLE_MAX_TEXT} 까지 받기로 했지만, 저장소 요금제의 파일 크기 한도가 그보다 낮게 잡혀 있습니다. 운영진에게 알려 주세요.`;
  }
  if (kind === "denied") {
    return "이 팀의 제출물을 올릴 권한이 없습니다. 다시 로그인한 뒤에도 같으면 운영진에게 알려 주세요.";
  }
  if (kind === "network") {
    return "연결이 끊겨 올리기가 멈췄습니다. 다시 올리면 멈춘 자리부터 이어서 올립니다.";
  }
  // 무엇이 틀렸는지 모르는 거절이다. "잠시 뒤에" 라고만 하면 같은 일을 되풀이하게 된다.
  return "파일을 올리지 못했습니다. 다시 올려도 같으면 운영진에게 알려 주세요.";
}

/**
 * 제출물 파일 하나를 보관함에 놓고, 놓인 경로를 돌려준다.
 *
 * 6MB 가 넘으면 나눠서 이어 올린다(lib/demoday/resumable.ts). 그보다 작으면 요청
 * 하나로 보낸다 - 나눌 것이 없고, 이 길은 글에 넣는 사진에서 이미 쓰고 있다.
 */
async function putDeliverable({
  folder,
  name,
  file,
  onProgress,
  signal,
}: {
  folder: string;
  name: string;
  file: File;
  onProgress?: (sentBytes: number, totalBytes: number) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const supabase = db();

  const direct = async () => {
    const path = `${folder}${name}`;
    const up = await supabase.storage
      .from(DELIVERABLES)
      .upload(path, file, { upsert: false, contentType: file.type || undefined });
    if (up.error) {
      const e = up.error as { message?: string; statusCode?: string | number; status?: number };
      const status = Number(e.statusCode ?? e.status) || null;
      const kind = classify(status, e.message ?? "");
      // 닿지 못한 것과 그 밖의 거절은 여기서 구분하지 못한다. 크기와 권한만 가려 말한다.
      fail(uploadMessage(kind === "network" ? "protocol" : kind), up.error);
    }
    onProgress?.(file.size, file.size);
    return path;
  };

  if (file.size <= CHUNK_BYTES) return direct();

  try {
    const done = await uploadResumable({
      baseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      apiKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
      token: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
      bucket: DELIVERABLES,
      folder,
      name,
      file,
      onProgress,
      signal,
    });
    return done.path;
  } catch (e) {
    if (!(e instanceof UploadError)) fail(uploadMessage("protocol"), e);
    const err = e as UploadError;
    if (err.kind === "aborted") fail("올리기를 그만두었습니다", err);
    /*
       나눠 올리는 길이 시작도 못 하고 거절당했으면(서버가 올리기를 받아 주지 않았고,
       크기나 권한 때문이 아니면) 요청 하나로 보내 본다. 이어 올리기가 안 되는 것뿐이고 올라가기는
       한다. 그 길도 같은 정책과 같은 크기 한도를 거친다.
    */
    if (err.kind === "protocol" && !err.started) {
      console.warn("[demoday] resumable upload refused, falling back", err.status);
      return direct();
    }
    return fail(uploadMessage(err.kind), err);
  }
}

/* ─── 저장소 ───────────────────────────────────────────────────────────── */

export const supabaseStore: DemodayStore = {
  watch(onChange) {
    watchers.add(onChange);
    void openSignal();
    return () => {
      watchers.delete(onChange);
    };
  },

  here() {
    return hereNow;
  },

  watchHere(onChange) {
    hereWatchers.add(onChange);
    void openSignal();
    return () => {
      hereWatchers.delete(onChange);
    };
  },

  enter(at) {
    let left = false;
    let mine: Here | null = null;
    void uid()
      .then(async (id) => {
        if (left) return;
        mine = { profileId: id, teamId: at.teamId, roundId: at.roundId };
        hereMine = mine;
        await openSignal();
        tellHere();
      })
      .catch(() => {
        /* 알리지 못해도 글을 쓰는 데는 지장이 없다 */
      });
    return () => {
      left = true;
      // 다른 글로 옮겨 가며 이미 새 자리를 알렸다면 그것은 건드리지 않는다.
      if (mine && hereMine === mine) {
        hereMine = null;
        tellHere();
      }
    };
  },

  async overview(): Promise<Overview> {
    const supabase = db();
    const me = await uid();

    const [season, teams, roster, rounds, evaluators, board, people, deliverables, profile, cards] =
      await Promise.all([
        supabase.from("demoday_seasons").select("*").eq("season", SEASON).maybeSingle(),
        supabase.from("demoday_teams").select("*").eq("season", SEASON).order("number"),
        supabase.from("demoday_team_roster").select("*").order("sort_order"),
        supabase.from("demoday_rounds").select("*").eq("season", SEASON).order("number"),
        supabase.from("demoday_round_evaluators").select("round_id, profile_id"),
        supabase.from("demoday_report_board").select("*"),
        supabase.from("member_public").select("id, name, generation, title, staff_generation"),
        supabase.from("demoday_deliverables").select("*").eq("season", SEASON).order("sort_order"),
        supabase.from("profiles").select("id, name, role, is_owner").eq("id", me).maybeSingle(),
        /*
           프로필 카드에 쓰는 메일 · 학과 · 사진(0030_member_card.sql).
           이것이 실패해도 전체를 실패시키지 않는다. 마이그레이션이 아직 적용되지
           않은 DB 에서는 이 함수가 없는데, 그렇다고 허브가 통째로 안 열리면 안 된다.
           그때는 위의 member_public 으로 이름과 기수만 채우고 카드는 그 줄을 뺀다.
        */
        supabase.rpc("member_cards"),
      ]);

    const broken = [season, teams, roster, rounds, evaluators, board, people, deliverables].find(
      (r) => r.error,
    );
    if (broken?.error) fail("데모데이 자료를 불러오지 못했습니다", broken.error);
    if (!season.data) fail("이번 시즌 데모데이가 아직 등록되지 않았습니다", null);

    const members = (roster.data ?? []) as Row[];
    const teamList: Team[] = ((teams.data ?? []) as Row[]).map((t) => ({
      id: t.id as string,
      number: t.number as number,
      name: (t.name as string) ?? null,
      serviceName: (t.service_name as string) ?? null,
      tagline: (t.tagline as string) ?? null,
      logoUrl: (t.logo_url as string) ?? null,
      links: (t.links as Team["links"]) ?? [],
      members: members
        .filter((m) => m.team_id === t.id)
        .map((m) => ({
          id: m.id as string,
          profileId: (m.profile_id as string) ?? null,
          name: m.name as string,
          isLead: !!m.is_lead,
        })),
    }));

    const byRound = new Map<string, string[]>();
    for (const e of (evaluators.data ?? []) as Row[]) {
      const list = byRound.get(e.round_id as string) ?? [];
      list.push(e.profile_id as string);
      byRound.set(e.round_id as string, list);
    }

    const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
    const who: Record<string, Person> = {};
    for (const p of (people.data ?? []) as Row[]) {
      who[p.id as string] = {
        id: p.id as string,
        name: (p.name as string) || "이름 없음",
        label: labelOf(p),
        staff: !!((p.title as string) ?? "").trim(),
      };
    }
    if (!cards.error) {
      for (const c of (cards.data ?? []) as Row[]) {
        const person = who[c.id as string];
        if (!person) continue;
        person.email = text(c.email);
        person.department = text(c.department);
        person.avatarUrl = text(c.avatar_url);
      }
    }

    const mine = (profile.data ?? {}) as Row;
    const roundList = ((rounds.data ?? []) as Row[]).map((r) =>
      toRound(r, byRound.get(r.id as string) ?? []),
    );
    const boardList = ((board.data ?? []) as Row[]).map(toBrief);

    // 마감이 지났는데 쓰던 글이 작성 중으로 남아 있으면 서버가 살펴보게 한다. 기다리지 않는다.
    const stuck = boardList.filter((b) => {
      if (b.status !== "draft" || !b.started) return false;
      const round = roundList.find((r) => r.id === b.roundId);
      return !!round && !round.publishedAt && Date.now() > new Date(round.dueAt).getTime();
    });
    if (stuck.length > 0) void settle(stuck.map((b) => b.id));

    return {
      season: toSeason(season.data as Row),
      teams: teamList,
      rounds: roundList,
      board: boardList,
      people: who,
      deliverables: ((deliverables.data ?? []) as Row[]).map(
        (d): Deliverable => ({
          id: d.id as string,
          key: d.key as string,
          title: d.title as string,
          description: (d.description as string) ?? null,
          dueAt: (d.due_at as string) ?? null,
          accept: (d.accept as string[]) ?? [],
        }),
      ),
      viewer: {
        id: me,
        name: (mine.name as string) || "이름 없음",
        isAdmin: mine.role === "admin" || mine.is_owner === true,
        teamId: teamList.find((t) => t.members.some((m) => m.profileId === me))?.id ?? null,
      },
    };
  },

  async report(teamId, roundId) {
    const { data, error } = await db()
      .from("demoday_reports")
      .select("*")
      .eq("team_id", teamId)
      .eq("round_id", roundId)
      .maybeSingle();
    if (error) fail("글을 불러오지 못했습니다", error);
    // 정책이 가린 글은 오류가 아니라 "없음" 으로 온다. 아직 볼 수 없는 글이다.
    return data ? toReport(data as Row) : null;
  },

  async saveReport(reportId, patch) {
    const me = await uid();
    const { data, error } = await db()
      .from("demoday_reports")
      .update({
        content: patch.content,
        excerpt: patch.excerpt,
        char_count: patch.charCount,
        last_edited_by: me,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reportId)
      .select("id");
    if (error) fail(say(error, "저장하지 못했습니다"), error);
    unchanged(data, "지금은 이 글을 고칠 수 없습니다. 회차가 공개됐거나 아직 열리지 않았습니다");
  },

  async versions(reportId) {
    const { data, error } = await db()
      .from("demoday_report_versions")
      .select("*")
      .eq("report_id", reportId)
      .order("id");
    if (error) fail("버전 기록을 불러오지 못했습니다", error);
    return ((data ?? []) as Row[]).map(
      (r): Version => ({
        id: String(r.id),
        reportId: r.report_id as string,
        kind: r.kind as Version["kind"],
        late: !!r.late,
        content: (r.content as Version["content"]) ?? {},
        charCount: (r.char_count as number) ?? 0,
        authorId: (r.author_id as string) ?? null,
        createdAt: r.created_at as string,
        updatedAt: r.updated_at as string,
      }),
    );
  },

  async submitReport(reportId) {
    const { data, error } = await db().rpc("demoday_submit_report", { p_report: reportId });
    if (error) fail(say(error, "제출하지 못했습니다"), error);
    announce();
    void pokeMail();
    return toReport(data as Row);
  },

  async unsubmitReport(reportId) {
    const { data, error } = await db().rpc("demoday_unsubmit_report", { p_report: reportId });
    if (error) fail(say(error, "제출을 취소하지 못했습니다"), error);
    announce();
    return toReport(data as Row);
  },

  settleDeadline(reportId) {
    return settle([reportId]);
  },

  async updateTeam(teamId, patch) {
    const row: Row = { updated_at: new Date().toISOString() };
    if ("name" in patch) row.name = patch.name?.trim() || null;
    if ("serviceName" in patch) row.service_name = patch.serviceName?.trim() || null;
    if ("tagline" in patch) row.tagline = patch.tagline?.trim() || null;
    if ("logoUrl" in patch) row.logo_url = patch.logoUrl || null;
    if ("links" in patch) row.links = patch.links ?? [];
    const { data, error } = await db().from("demoday_teams").update(row).eq("id", teamId).select("id");
    if (error) fail(say(error, "팀 정보를 저장하지 못했습니다"), error);
    unchanged(data, "이 팀의 정보를 고칠 권한이 없습니다");
    announce();
  },

  async evaluations(roundId) {
    const supabase = db();
    const reports = await supabase.from("demoday_report_board").select("id").eq("round_id", roundId);
    if (reports.error) fail("평가를 불러오지 못했습니다", reports.error);
    const ids = ((reports.data ?? []) as Row[]).map((r) => r.id as string);
    if (ids.length === 0) return [];
    const { data, error } = await supabase.from("demoday_evaluations").select("*").in("report_id", ids);
    if (error) fail("평가를 불러오지 못했습니다", error);
    return ((data ?? []) as Row[]).map(toEvaluation);
  },

  async saveEvaluation(reportId, patch) {
    const me = await uid();
    const supabase = db();
    const values = {
      scores: patch.scores,
      comment: patch.comment,
      status: patch.done ? "done" : "draft",
      completed_at: patch.done ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    /*
       upsert 를 쓰지 않는다. upsert 는 "겹치면 보낸 칸을 전부 고친다" 는 문장이 되는데,
       거기에 report_id 와 evaluator_id 가 들어간다. 이 두 칸은 고칠 권한을 주지 않았고
       (평가를 다른 글로 옮길 수 없게), DB 는 겹치지 않을 때에도 그 권한을 먼저 본다.
       그래서 첫 저장부터 거절됐다. 있는 줄을 고치고, 없으면 넣는다.
    */
    const mine = () =>
      supabase
        .from("demoday_evaluations")
        .update(values)
        .eq("report_id", reportId)
        .eq("evaluator_id", me)
        .select("*");

    let saved = await mine();
    if (!saved.error && (saved.data ?? []).length === 0) {
      const made = await supabase
        .from("demoday_evaluations")
        .insert({ report_id: reportId, evaluator_id: me, ...values })
        .select("*");
      // 다른 탭이 방금 먼저 넣었으면(겹침) 그 줄을 고친다.
      saved = made.error?.code === "23505" ? await mine() : made;
    }
    if (saved.error) fail(say(saved.error, "평가를 저장하지 못했습니다"), saved.error);
    const row = (saved.data ?? [])[0];
    if (!row) fail("이 글은 지금 평가할 수 없습니다. 공개됐거나 평가 대상이 아닙니다", null);
    if (patch.done) {
      announce();
      // 자동 공개인 회차는 마지막 평가가 끝나는 순간 DB 가 공개한다. 공개됐으면 알림이 나간다.
      void pokeMail();
    }
    return toEvaluation(row as Row);
  },

  async scores(roundId) {
    const { data, error } = await db().rpc("demoday_round_scores", { p_round: roundId });
    if (error) fail("점수를 불러오지 못했습니다", error);
    return ((data ?? []) as Row[]).map(
      (r): TeamScore => ({
        teamId: r.team_id as string,
        score: Number(r.score),
        evaluations: Number(r.evaluations),
        penalty: Number(r.penalty ?? 0),
      }),
    );
  },

  async publishRound(roundId, opts = {}) {
    const { data, error } = await db().rpc("demoday_publish_round", {
      p_round: roundId,
      p_selected: opts.selectedTeamId ?? null,
      p_note: opts.note ?? null,
      p_force: !!opts.force,
    });
    if (error) fail(say(error, "공개하지 못했습니다"), error);
    announce();
    void pokeMail();
    const row = data as Row;
    const ev = await db().from("demoday_round_evaluators").select("profile_id").eq("round_id", roundId);
    return toRound(row, ((ev.data ?? []) as Row[]).map((e) => e.profile_id as string));
  },

  async setEvaluators(roundId, profileIds) {
    const supabase = db();
    /*
       바뀐 것만 넣고 뺀다. 전부 지우고 다시 넣으면 넣는 쪽이 실패했을 때 평가자가
       한 명도 없는 회차가 남는다. 넣는 것을 먼저 한다 - 중간에 실패해도 평가자가
       줄어들지는 않게.
    */
    const now = await supabase.from("demoday_round_evaluators").select("profile_id").eq("round_id", roundId);
    if (now.error) fail(say(now.error, "평가자를 불러오지 못했습니다"), now.error);
    const had = new Set(((now.data ?? []) as Row[]).map((r) => r.profile_id as string));
    const want = new Set(profileIds);
    const add = profileIds.filter((id) => !had.has(id));
    const drop = Array.from(had).filter((id) => !want.has(id));

    if (add.length > 0) {
      const { error } = await supabase
        .from("demoday_round_evaluators")
        .insert(add.map((id) => ({ round_id: roundId, profile_id: id })));
      if (error) fail(say(error, "평가자를 저장하지 못했습니다"), error);
    }
    if (drop.length > 0) {
      const { error } = await supabase
        .from("demoday_round_evaluators")
        .delete()
        .eq("round_id", roundId)
        .in("profile_id", drop);
      if (error) fail(say(error, "평가자를 저장하지 못했습니다"), error);
    }
    announce();
  },

  async waivePenalty(reportId, waived) {
    const { error } = await db().rpc("demoday_waive_penalty", { p_report: reportId, p_waived: waived });
    if (error) fail(say(error, "감점을 바꾸지 못했습니다"), error);
    announce();
  },

  async updateSeason(patch) {
    // 화면의 이름을 DB 의 이름으로. 넘어온 것만 바꾼다.
    const row: Row = {};
    if (patch.showRanking !== undefined) row.show_ranking = patch.showRanking;
    if (patch.latePenalty !== undefined) row.late_penalty = patch.latePenalty;
    if (patch.lateEditPenalty !== undefined) row.late_edit_penalty = patch.lateEditPenalty;
    if (patch.remindHours !== undefined) row.remind_hours = patch.remindHours;
    if (Object.keys(row).length === 0) return;
    const { data, error } = await db()
      .from("demoday_seasons")
      .update(row)
      .eq("season", SEASON)
      .select("season");
    if (error) fail(say(error, "설정을 저장하지 못했습니다"), error);
    unchanged(data, "운영진만 설정을 바꿀 수 있습니다");
    announce();
  },

  async updateRound(roundId, patch) {
    // 공개된 회차는 건드리지 않는다. 조건에 걸리지 않으면 바뀐 줄이 없다.
    const { data, error } = await db()
      .from("demoday_rounds")
      .update({ due_at: patch.dueAt })
      .eq("id", roundId)
      .is("published_at", null)
      .select("id");
    if (error) fail(say(error, "마감을 옮기지 못했습니다"), error);
    if ((data ?? []).length === 0) fail("공개된 회차의 마감은 옮길 수 없습니다", null);
    announce();
  },

  async mailLog() {
    const { data, error } = await db()
      .from("demoday_mail_log")
      .select("*")
      .eq("season", SEASON)
      .order("sent_at", { ascending: false })
      .limit(300);
    if (error) fail("보낸 알림을 불러오지 못했습니다", error);
    return ((data ?? []) as Row[]).map(
      (r): MailLogEntry => ({
        id: String(r.id),
        roundNumber: r.round_number as number,
        kind: r.kind as string,
        toEmail: r.to_email as string,
        sentAt: r.sent_at as string,
      }),
    );
  },

  async setPublishMode(roundId, mode) {
    const { data, error } = await db()
      .from("demoday_rounds")
      .update({ publish_mode: mode })
      .eq("id", roundId)
      .select("id");
    if (error) fail(say(error, "공개 방식을 저장하지 못했습니다"), error);
    unchanged(data, "운영진만 공개 방식을 바꿀 수 있습니다");
    announce();
  },

  async comments(reportId) {
    const { data, error } = await db()
      .from("demoday_comments")
      .select("*")
      .eq("report_id", reportId)
      .order("created_at");
    if (error) fail("댓글을 불러오지 못했습니다", error);
    return ((data ?? []) as Row[]).map(toComment);
  },

  async addComment(input) {
    const me = await uid();
    const { data, error } = await db()
      .from("demoday_comments")
      .insert({
        report_id: input.reportId,
        parent_id: input.parentId ?? null,
        author_id: me,
        scope: input.scope,
        section: input.section ?? null,
        body: input.body,
      })
      .select("*")
      .single();
    if (error) fail(say(error, "댓글을 남기지 못했습니다"), error);
    announce();
    return toComment(data as Row);
  },

  async removeComment(commentId) {
    const { data, error } = await db()
      .from("demoday_comments")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", commentId)
      .select("id");
    if (error) fail(say(error, "댓글을 지우지 못했습니다"), error);
    unchanged(data, "이 댓글을 지울 권한이 없습니다");
    announce();
  },

  async markViewed(reportId) {
    // 조회수는 못 올려도 읽는 데 지장이 없다. 실패를 화면에 올리지 않는다.
    await db().rpc("demoday_mark_viewed", { p_report: reportId });
  },

  async submissions() {
    const { data, error } = await db()
      .from("demoday_submissions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) fail("제출물을 불러오지 못했습니다", error);
    return ((data ?? []) as Row[]).map(toSubmission);
  },

  async addSubmission({ deliverableId, teamId, file, note, onProgress, signal }) {
    const supabase = db();
    const me = await uid();
    // 첫 폴더가 팀이다. 보관함 정책이 이 폴더 이름으로 팀원인지 본다.
    const folder = `${teamId}/${deliverableId}/`;
    const name = `${Date.now()}-${storageName(file.name)}`;
    // 이어 올린 파일은 앞서 올리다 만 경로에 놓인다. 기록에는 실제로 놓인 경로를 적는다.
    const path = await putDeliverable({ folder, name, file, onProgress, signal });

    const { data, error } = await supabase
      .from("demoday_submissions")
      .insert({
        deliverable_id: deliverableId,
        team_id: teamId,
        path,
        file_name: file.name,
        size_bytes: file.size,
        mime: file.type || null,
        note: note ?? null,
        uploaded_by: me,
      })
      .select("*")
      .single();
    if (error) fail(say(error, "제출을 기록하지 못했습니다"), error);
    announce();
    return toSubmission(data as Row);
  },

  async submissionUrl(submission) {
    const { data, error } = await db()
      .storage.from("demoday-deliverables")
      .createSignedUrl(submission.path, 300, { download: submission.fileName });
    if (error || !data) fail("파일 주소를 만들지 못했습니다", error);
    return data!.signedUrl;
  },

  async uploadFile(file) {
    const supabase = db();
    const me = await uid();
    const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    // 사람마다 폴더를 가른다. 주소는 임의 문자열이라 추측할 수 없다.
    const path = `${me}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext || "bin"}`;
    const { error } = await supabase.storage
      .from("demoday-files")
      .upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type || undefined });
    if (error) fail("파일을 올리지 못했습니다", error);
    const { data } = supabase.storage.from("demoday-files").getPublicUrl(path);
    return { url: data.publicUrl, name: file.name, size: file.size };
  },

  ownsFile: (url) =>
    url.startsWith(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/demoday-files/`,
    ),
};
