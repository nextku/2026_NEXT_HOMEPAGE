import { timingSafeEqual } from "crypto";

/*
   "next" 가 아니라 "next/types" 에서 가져온다. 저장소 뿌리에 next.d.ts 가 있어서
   (react-pannellum 선언용) 타입 검사기가 "next" 를 그 파일로 읽고 모듈이 아니라고 한다.
*/
import type { NextApiRequest, NextApiResponse } from "next/types";

import { esc, recordMailFailure, rows, sendMail, shell } from "lib/mail";
import { sweepMemberMail } from "lib/memberMailSweep";

/**
 * 데모데이 알림 메일.
 *
 * 메일을 보내기 전에 한 가지를 먼저 한다.
 *   0) 자동 제출: 마감이 지난 회차에서, 마감 때 쓴 글이 있는데 아직 작성 중인 글을
 *      제출로 바꾼다(0037_demoday_auto_submit.sql). 누가 낸 것으로 볼지가 여기서
 *      정해지므로 메일보다 먼저다. 마감 시각에 맞춰 도는 것이 따로 없어서, 마감 뒤에
 *      이 자리가 처음 불릴 때 바뀐다.
 *
 * 그다음 네 가지를 보낸다.
 *   1) 마감 알림: 마감 54시간 전과 6시간 전(시즌 설정), 그리고 마감 1시간 전에 한 번 더.
 *      그 회차를 아직 안 낸 팀의 팀원에게. 마지막 것은 마감 때 일어나는 일을 알린다.
 *   2) 제출 알림: 팀이 트래커를 내면 운영진에게 한 통. 자동으로 제출된 글은 보내지
 *      않는다 - 그것은 평가 요청에 한꺼번에 적힌다.
 *   3) 평가 요청: 마감이 지나 평가가 열리면 그 회차의 평가자에게. 평가 기한을 적는다.
 *   4) 공개 알림: 회차의 평가가 공개되면 모든 팀원에게. 선정이 있는 회차는 선정 팀을 적는다.
 *
 * 부르는 곳은 둘이다.
 *   - Vercel 의 예약 작업이 하루 네 번 부른다(vercel.json). 낮 12시와 저녁 6시는 며칠
 *     전부터 걸리는 마감 알림을, 밤 11시는 마감 1시간 전의 마지막 알림을, 밤 12시는
 *     마감 직후의 평가 요청을 맡는다. CRON_SECRET 으로 확인한다. 이 계정에서는 예약
 *     작업이 정시가 아니라 그 시각 뒤 한 시간 안에 돈다(지금까지는 매번 5분쯤 뒤였다).
 *   - 학회원의 브라우저가 부른다. 트래커를 낸 직후, 평가를 마친 직후, 회차를 공개한
 *     직후, 그리고 마감이 지났는데 작성 중으로 남은 글이 보일 때(lib/demoday/supabase.ts
 *     의 pokeMail 과 settleDeadline). 로그인 토큰으로 확인한다. 제출 알림 · 공개 알림과
 *     자동 제출이 다음 예약 작업까지 기다리지 않게 하려는 것이다.
 *
 * 누가 부르든 하는 일은 같다: "지금 보내야 하는데 아직 안 보낸 것" 을 찾아 보낸다.
 * 무엇을 보낼지를 부르는 쪽이 정하지 않으므로, 아무리 여러 번 불려도 같은 메일이
 * 두 번 가지 않고, 예약 작업이 한 번 빠져도 다음에 부를 때 따라잡는다.
 *
 * 두 번 보내지 않게 하는 방법: 보내기 전에 demoday_mail_log 에 먼저 적는다. 그 표는
 * (시즌, 회차, 종류, 받는 사람) 이 겹치지 못하게 되어 있어서, 동시에 두 번 불려도
 * 적는 데 성공한 쪽만 보낸다. 보내다 실패하면 적은 것을 지워 다음에 다시 보낸다.
 *
 * 서비스 키로 읽는다. 이 요청은 팀원의 메일 주소와 모든 팀의 제출 상태를 봐야
 * 하는데, 그것은 어느 한 사람의 권한으로 읽히지 않는다. 그래서 이 파일은 받은
 * 값으로 조회 조건을 만들지 않는다 - 읽는 범위는 늘 "이번 시즌 전체" 로 고정이다.
 */

const SEASON = 15;
const SITE = "https://www.next-ku.com";
const REPLY_TO = "nextku.contact@gmail.com";

type Row = Record<string, unknown>;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// 이름을 둘 다 받는다(pages/api/staff-emails.ts 에 적은 이유와 같다).
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

/** 서비스 키로 REST 를 부른다. SDK 를 쓰지 않는 이유는 lib/mail.ts 와 같다. */
async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY as string,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path.split("?")[0]} ${res.status} ${text.slice(0, 200)}`);
  return (text ? JSON.parse(text) : []) as Row[];
}

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * 부른 쪽을 확인한다.
 *
 * 예약 작업은 공유 비밀로, 사람은 로그인 토큰으로. 토큰은 Supabase 에 물어 확인하고
 * 승인된 학회원인지도 본다 - 토큰만 있으면 되는 것으로 두면 가입만 하고 승인받지
 * 않은 사람도 이 자리를 부를 수 있다.
 */
async function caller(req: NextApiRequest): Promise<"cron" | "member" | null> {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;

  const secret = process.env.CRON_SECRET;
  if (secret && same(token, secret)) return "cron";

  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: PUBLIC_KEY as string, Authorization: `Bearer ${token}` },
  }).catch(() => null);
  if (!who?.ok) return null;
  const user = (await who.json().catch(() => null)) as { id?: string } | null;
  if (!user?.id || !/^[0-9a-f-]{36}$/i.test(user.id)) return null;

  const profile = await rest(`profiles?select=status&id=eq.${user.id}`).catch(() => []);
  return profile[0]?.status === "approved" ? "member" : null;
}

/*
   학회원의 브라우저가 부를 때 살피는 범위는 좁다: 방금 낸 글의 제출 알림, 마감
   1시간 전의 마지막 알림, 평가 요청, 공개 알림.

   학회원은 이 자리를 몇 번이든 부를 수 있다. 며칠 전부터 걸리는 마감 알림까지 여기서
   보내면, 보내기에 실패한 주소가 있을 때 부를 때마다 다시 시도하게 된다(실패하면
   기록을 지우므로). 그것은 예약 작업만 보낸다. 마지막 알림은 마감까지 한 시간 동안만,
   평가 요청은 공개 전까지만, 공개 알림은 공개 뒤 사흘 동안만 걸리므로 다시 시도하는
   횟수에 끝이 있다. 제출 알림도 낸 지 얼마 안 된 것만 본다. 그보다 오래된 것은 예약
   작업이 챙긴다.
*/
const FRESH_MS = 15 * 60_000;

/** 마지막 알림. 마감 이만큼 전부터 걸린다. 시즌 설정과 상관없이 늘 보낸다(대표가 정함, 2026-12-06). */
const LAST_HOURS = 1;

/**
 * 평가 기한. 트래커 마감 뒤 이만큼 안에 평가를 마쳐 달라고 평가자에게 적어 보낸다.
 * 금요일 밤 마감이면 일요일 밤이다. 운영진이 토·일 이틀 동안 평가한다(대표가 정함,
 * 2026-12-10. 그 전에는 일요일 밤 마감에 화요일 밤까지였다). 기한이 지나도 평가
 * 화면은 닫히지 않는다 - 메일에 적는 약속일 뿐이다.
 */
const REVIEW_HOURS = 48;

/** 공개 알림은 공개 뒤 이만큼 동안만 챙긴다. 이 기능을 넣기 전에 공개된 회차에 뒤늦게 보내지 않게. */
const PUBLISH_WINDOW_MS = 3 * 86_400_000;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 한 통 보낸다. 던지지 않는다.
 *
 * sendMail 은 응답이 오면 결과를 돌려주지만 연결이 끊기면 던진다. 던진 채로 두면
 * 먼저 적어 둔 기록이 남아서 그 메일은 "보낸 것" 이 되어 다시는 나가지 않는다.
 * 메일 서비스는 1초에 두 통까지만 받는다. 넘겼다고 하면(429) 잠깐 쉬고 다시 보낸다.
 */
async function send(args: Parameters<typeof sendMail>[0]) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let result: { ok: boolean; error: string | null };
    try {
      result = await sendMail(args);
    } catch (e) {
      result = { ok: false, error: e instanceof Error ? e.message : "network error" };
    }
    if (result.ok || !/^429\b/.test(result.error ?? "")) return result;
    await wait(1200);
  }
  return { ok: false, error: "429 rate limited" };
}

/* ─── 날짜 ─────────────────────────────────────────────────────────────── */

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

/** 서버가 어느 시간대에서 돌든 한국 시각으로 적는다. "12월 6일 (일) 23:59" */
function koDateTime(iso: string) {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEK[d.getUTCDay()]}) ${hh}:${mm}`;
}

const kstDay = (ms: number) => Math.floor((ms + 9 * 3600_000) / 86_400_000);

/* ─── 보낸 기록 ────────────────────────────────────────────────────────── */

/** 보내기 전에 먼저 적는다. 적는 데 성공하면 그 줄의 id 를, 이미 있으면 null 을 준다. */
async function claim(roundNumber: number, kind: string, toEmail: string) {
  const made = await rest(
    "demoday_mail_log?on_conflict=season,round_number,kind,to_email",
    {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ season: SEASON, round_number: roundNumber, kind, to_email: toEmail }),
    },
  );
  return made[0] ? String(made[0].id) : null;
}

/** 못 보냈으면 적은 것을 지운다. 다음에 불릴 때 다시 보내게. */
async function release(id: string) {
  await rest(`demoday_mail_log?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
    () => undefined,
  );
}

const validEmail = (v: unknown): v is string =>
  typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const link = (href: string, label: string) =>
  `<p style="margin:22px 0 0;font-size:15px;"><a href="${esc(href)}" style="color:#17150F;font-weight:700;">${esc(label)}</a></p>`;

/* ─── 본체 ─────────────────────────────────────────────────────────────── */

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  }
  if (!SUPABASE_URL || !PUBLIC_KEY || !SERVICE_KEY) {
    return res.status(500).json({ error: "server not configured" });
  }
  // 무엇이 틀렸는지는 알려주지 않는다.
  const from = await caller(req);
  if (!from) return res.status(401).json({ error: "unauthorized" });

  /*
     ?dry=1 이면 보내지 않고 "지금 부르면 몇 통이 나갈지" 만 센다. 설정을 마친 뒤
     실제로 보내기 전에 확인하는 데 쓴다. 기록에도 적지 않는다.
  */
  const dry = req.query.dry !== undefined;

  try {
    const [seasons, rounds, teams] = await Promise.all([
      rest(`demoday_seasons?select=remind_hours,late_penalty,late_edit_penalty&season=eq.${SEASON}`),
      rest(
        `demoday_rounds?select=id,number,due_at,published_at,is_selection,selected_team_id&season=eq.${SEASON}&order=number`,
      ),
      rest(`demoday_teams?select=id,number,name&season=eq.${SEASON}&order=number`),
    ]);
    if (!seasons[0] || teams.length === 0) return res.status(200).json({ ok: true, sent: 0 });

    /*
       0) 자동 제출. 글을 읽기 전에 한다 - 아래의 "누가 냈나" 가 이것으로 달라진다.
       미리 세어 볼 때는 바꾸지 않는다. 실패해도 메일은 그대로 챙긴다: 함수가 아직 없는
       DB(0037 을 적용하기 전)에서도 이 자리는 돌아야 하고, 다음에 불릴 때 다시 해 본다.
    */
    let autoSubmitted = 0;
    if (!dry) {
      autoSubmitted = await rest("rpc/demoday_auto_submit", { method: "POST", body: "{}" })
        .then((done) => done.length)
        .catch((e) => {
          console.error("[demoday/mail] auto submit", e);
          return 0;
        });
    }

    const teamIds = teams.map((t) => t.id as string).join(",");
    const roundIds = rounds.map((r) => r.id as string).join(",");
    const [members, reports, staff, seats] = await Promise.all([
      rest(`demoday_team_members?select=team_id,name,email,profile_id,is_lead&team_id=in.(${teamIds})`),
      rest(`demoday_reports?select=id,team_id,round_id,status,submitted_at,char_count&round_id=in.(${roundIds})`),
      rest(`profiles?select=id,email,name&status=eq.approved&or=(role.eq.admin,is_owner.eq.true)`),
      rest(`demoday_round_evaluators?select=round_id,profile_id&round_id=in.(${roundIds})`),
    ]);
    const evaluatorIds = Array.from(new Set(seats.map((e) => e.profile_id as string)));
    const evaluators = evaluatorIds.length
      ? await rest(`profiles?select=id,email,name&status=eq.approved&id=in.(${evaluatorIds.join(",")})`)
      : [];

    // 가입한 팀원은 계정의 주소로 보낸다. 명단에 적힌 주소와 다를 수 있다.
    const linked = members.map((m) => m.profile_id as string | null).filter(Boolean) as string[];
    const accounts = linked.length
      ? await rest(`profiles?select=id,email&id=in.(${linked.join(",")})`)
      : [];
    const accountMail = new Map(accounts.map((p) => [p.id as string, p.email as string]));

    /*
       팀에 속한 운영진은 위클리 트래커를 쓰지 않는다(0038_demoday_staff_read_only.sql).
       쓰라는 마감 알림도 보내지 않는다. 팀 명단은 계정 없이 메일만 적혀 있을 수 있어
       번호와 주소 둘 다로 가린다.
    */
    const staffIds = new Set(staff.map((p) => p.id as string));
    const staffAddrs = new Set(
      staff.map((p) => String(p.email ?? "").trim().toLowerCase()).filter(Boolean),
    );

    /*
       이미 보낸 것. 미리 세어 볼 때는 이것으로 세고, 실제로 보낼 때는 이미 받은 사람을
       건너뛰는 데 쓴다. 이것이 없으면 공개 알림이 걸려 있는 사흘 동안 불릴 때마다 팀원
       수만큼 "적어 보기" 를 한다. 두 번 보내지 않게 막는 것은 여전히 claim 이다 - 이
       목록은 일을 줄일 뿐이라, 한 번에 읽히는 1000줄을 넘겨 옛 줄이 빠져도 틀리지 않는다.
    */
    const logged = new Set(
      (
        await rest(
          `demoday_mail_log?select=round_number,kind,to_email&season=eq.${SEASON}&order=sent_at.desc&limit=1000`,
        )
      ).map((l) => `${l.round_number}|${l.kind}|${l.to_email}`),
    );
    const already = (n: number, kind: string, to: string) => logged.has(`${n}|${kind}|${to}`);

    const teamLabel = (t: Row) => ((t.name as string) ?? "").trim() || `팀 ${t.number}`;
    const now = Date.now();
    const remindHours = Array.from(
      new Set([...((seasons[0].remind_hours as number[]) ?? []).filter((h) => h > 0), LAST_HOURS]),
    );
    const penalty = Number(seasons[0].late_penalty ?? 0);
    const editPenalty = Number(seasons[0].late_edit_penalty ?? 0);
    /** 누가 눌러서 낸 것이 아니라 마감 때 자동으로 제출된 글인가. 제출 시각이 마감 시각과 같다. */
    const isAuto = (rep: Row, round: Row) =>
      rep.status === "submitted" &&
      !!rep.submitted_at &&
      new Date(rep.submitted_at as string).getTime() === new Date(round.due_at as string).getTime();
    let reminders = 0;
    let notices = 0;
    let requests = 0;
    let published = 0;
    const failed: string[] = [];

    /* 1) 마감 알림 */
    for (const round of rounds) {
      if (round.published_at) continue;
      const due = new Date(round.due_at as string).getTime();
      if (now >= due) continue;
      const hoursLeft = (due - now) / 3600_000;
      // 지금 걸리는 알림 가운데 마감에 가장 가까운 것 하나만 보낸다. 예약 작업이
      // 한 번 빠져서 두 알림이 한꺼번에 걸려도 두 통이 가지 않는다.
      // 학회원의 브라우저가 불렀을 때는 마지막 알림만 본다(이유는 FRESH_MS 위에 적었다).
      const dueNow = remindHours.filter(
        (h) => hoursLeft <= h && (from === "cron" || h <= LAST_HOURS),
      );
      if (dueNow.length === 0) continue;
      const h = Math.min(...dueNow);
      const n = round.number as number;
      const today = kstDay(now) === kstDay(due);
      const dueText = today ? "오늘 밤 12시" : koDateTime(round.due_at as string);
      // 마지막 알림은 말이 다르다. 남은 시간과, 마감 때 무슨 일이 일어나는지를 적는다.
      const last = h <= LAST_HOURS;
      const minutes = Math.max(1, Math.round(hoursLeft * 60));

      for (const team of teams) {
        const rep = reports.find((r) => r.team_id === team.id && r.round_id === round.id);
        if (rep?.status === "submitted") continue;
        /*
           쓴 글이 있는 팀은 마감 때 그 글이 그대로 제출된다. 그래서 알릴 것은 "그 뒤에
           고치면 감점" 이다. 쓴 글이 없는 팀은 자동으로 제출되지 않고, 마감 뒤에 내면 지각이다.
        */
        const started = Number(rep?.char_count ?? 0) > 0;
        const cost = started
          ? `마감이 지나면 그때까지 쓴 글이 그대로 제출됩니다. 그 뒤에 고치면 수정 기록이 남고, 의미 있는 수정이면 평가 점수에서 ${
              editPenalty > 0 ? `${editPenalty}점이 ` : ""
            }감점됩니다.`
          : `아직 쓴 글이 없습니다. 마감까지 쓴 글이 없으면 제출되지 않고, 마감을 넘겨 내면 지각으로 기록${
              penalty > 0 ? `되고 평가 점수에서 ${penalty}점이 감점됩니다.` : "됩니다."
            }`;

        for (const m of members.filter((x) => x.team_id === team.id)) {
          const to = accountMail.get(m.profile_id as string) ?? m.email;
          if (!validEmail(to)) continue;
          if (staffIds.has(m.profile_id as string) || staffAddrs.has(to.trim().toLowerCase())) continue;
          if (already(n, `remind-${h}`, to.trim().toLowerCase())) continue;
          if (dry) {
            reminders += 1;
            continue;
          }
          const id = await claim(n, `remind-${h}`, to.trim().toLowerCase());
          if (!id) continue;

          const url = `${SITE}/members/demoday/tracker/${n}/${team.number}`;
          const sent = await send({
            to: to.trim(),
            replyTo: REPLY_TO,
            subject: last
              ? `[NEXT] ${n}회차 위클리 트래커가 곧 마감됩니다. 아직 제출되지 않았습니다`
              : `[NEXT] ${n}회차 위클리 트래커 마감은 ${dueText}입니다`,
            html: shell({
              title: last
                ? `${n}회차 마감까지 ${minutes}분 남았습니다`
                : `${n}회차 위클리 트래커를 아직 내지 않았습니다`,
              lead: last
                ? `${esc(m.name)}님, ${esc(teamLabel(team))}의 ${n}회차 위클리 트래커가 아직 제출되지 않았습니다. ${cost}`
                : `${esc(m.name)}님, ${esc(teamLabel(team))}의 ${n}회차 위클리 트래커가 아직 제출되지 않았습니다. 마감이 지나면 그때까지 쓴 글이 그대로 제출되고, 그 뒤에 고치면 기록이 남아 점수에서 빠집니다.`,
              middle:
                rows([
                  ["마감", koDateTime(round.due_at as string)],
                  ["팀", teamLabel(team)],
                ]) + link(url, "트래커 쓰러 가기"),
              note: "데모데이 준비 일정에 맞춰 자동으로 보내는 메일입니다. 팀원 중 한 명이 내면 팀 전체가 낸 것으로 처리됩니다.",
            }),
          });
          // 1초에 두 통을 넘기지 않게 사이를 둔다.
          await wait(550);
          if (sent.ok) reminders += 1;
          else {
            await release(id);
            failed.push(`remind-${h}`);
            await recordMailFailure({
              kind: `demoday-remind-${h}`,
              to_email: to.trim(),
              name: String(m.name ?? ""),
              reason: sent.error,
            });
          }
        }
      }
    }

    /* 2) 제출 알림 */
    const staffMails = Array.from(
      new Set(staff.map((p) => p.email).filter(validEmail).map((e) => e.trim())),
    );
    if (staffMails.length > 0) {
      for (const rep of reports) {
        if (rep.status !== "submitted" || !rep.submitted_at) continue;
        const round = rounds.find((r) => r.id === rep.round_id);
        const team = teams.find((t) => t.id === rep.team_id);
        if (!round || !team || round.published_at) continue;
        // 자동으로 제출된 글은 알리지 않는다. 여러 팀이 한꺼번에 바뀌고, 평가 요청에 모두 적힌다.
        if (isAuto(rep, round)) continue;
        if (
          from === "member" &&
          now - new Date(rep.submitted_at as string).getTime() > FRESH_MS
        ) {
          continue;
        }
        const n = round.number as number;

        if (already(n, `submit-t${team.number}`, "staff")) continue;
        if (dry) {
          notices += 1;
          continue;
        }
        // 받는 사람 칸에는 주소 대신 "staff" 를 적는다. 운영진 전체에게 한 통이다.
        const id = await claim(n, `submit-t${team.number}`, "staff");
        if (!id) continue;

        const late =
          new Date(rep.submitted_at as string).getTime() > new Date(round.due_at as string).getTime();
        const count = reports.filter((r) => r.round_id === round.id && r.status === "submitted").length;
        const names = members
          .filter((m) => m.team_id === team.id)
          .sort((a, b) => Number(b.is_lead) - Number(a.is_lead))
          .map((m) => m.name)
          .join(" · ");

        const sent = await send({
          to: staffMails,
          replyTo: REPLY_TO,
          subject: `[NEXT] ${n}회차 트래커 제출: ${teamLabel(team)}${late ? " (지각)" : ""}`,
          html: shell({
            title: `${n}회차 트래커 제출: ${esc(teamLabel(team))}`,
            lead: `${n}회차 위클리 트래커가 제출되었습니다. 지금까지 ${teams.length}팀 중 ${count}팀이 냈습니다.`,
            middle:
              rows([
                ["팀", teamLabel(team)],
                ["팀원", names],
                ["제출", koDateTime(rep.submitted_at as string) + (late ? " · 마감을 넘김" : "")],
                ["마감", koDateTime(round.due_at as string)],
              ]) + link(`${SITE}/members/demoday/review?round=${n}`, "평가 화면 열기"),
            note: "팀이 트래커를 내면 운영진에게 자동으로 보내는 메일입니다. 글은 마감 뒤에 평가 화면에서 열립니다.",
          }),
        });
        if (sent.ok) notices += 1;
        else {
          await release(id);
          failed.push(`submit-t${team.number}`);
          await recordMailFailure({
            kind: "demoday-submit",
            to_email: "staff",
            name: teamLabel(team),
            reason: sent.error,
          });
        }
      }
    }

    /* 3) 평가 요청 */
    /*
       평가는 마감이 지나야 열린다(여섯 팀이 일찍 다 냈어도 마감 전에는 고칠 수 있다).
       그래서 마감이 지난 뒤 처음 불릴 때, 그 회차의 평가자 한 사람에게 한 통씩 보낸다.
       평가자를 나중에 더하면 그 사람에게만 다음에 불릴 때 나간다.
    */
    for (const round of rounds) {
      if (round.published_at) continue;
      const due = new Date(round.due_at as string).getTime();
      if (now <= due) continue;
      const n = round.number as number;
      const judges = seats
        .filter((e) => e.round_id === round.id)
        .map((e) => evaluators.find((p) => p.id === e.profile_id))
        .filter((p): p is Row => !!p && validEmail(p.email));
      if (judges.length === 0) continue;

      const sentTeams = teams.filter((t) =>
        reports.some((r) => r.round_id === round.id && r.team_id === t.id && r.status === "submitted"),
      );
      const missing = teams.filter((t) => !sentTeams.includes(t));
      // 누르지 않아 마감 때 자동으로 제출된 팀. 덜 쓴 글일 수 있어 평가자에게 따로 알린다.
      const autoTeams = sentTeams.filter((t) =>
        reports.some((r) => r.round_id === round.id && r.team_id === t.id && isAuto(r, round)),
      );
      const pressed = sentTeams.filter((t) => !autoTeams.includes(t));
      const reviewDue = new Date(due + REVIEW_HOURS * 3600_000).toISOString();

      for (const judge of judges) {
        const to = (judge.email as string).trim();
        if (already(n, "review-request", to.toLowerCase())) continue;
        if (dry) {
          requests += 1;
          continue;
        }
        const id = await claim(n, "review-request", to.toLowerCase());
        if (!id) continue;

        const sent = await send({
          to,
          replyTo: REPLY_TO,
          subject: `[NEXT] ${n}회차 평가를 ${koDateTime(reviewDue)}까지 부탁드립니다`,
          html: shell({
            title: `${n}회차 평가가 열렸습니다`,
            lead: `${esc(judge.name)}님, ${n}회차 위클리 트래커가 마감되어 평가가 열렸습니다. ${teams.length}팀 중 ${sentTeams.length}팀이 냈습니다. ${esc(koDateTime(reviewDue))}까지 평가를 마쳐 주세요.`,
            middle:
              rows([
                ["평가 기한", koDateTime(reviewDue)],
                ["제출", pressed.length > 0 ? pressed.map(teamLabel).join(" · ") : "없음"],
                ...(autoTeams.length > 0
                  ? ([["마감 때 자동 제출", autoTeams.map(teamLabel).join(" · ")]] as [string, string][])
                  : []),
                ...(missing.length > 0
                  ? ([["미제출", missing.map(teamLabel).join(" · ")]] as [string, string][])
                  : []),
              ]) + link(`${SITE}/members/demoday/review?round=${n}`, "평가 화면 열기"),
            note: "이 회차의 평가자로 등록된 분께 자동으로 보내는 메일입니다. 마감까지 제출을 누르지 않은 팀의 글은 마감 때의 내용으로 자동 제출됩니다. 마감 뒤에 고친 내용은 평가 화면의 버전 기록에서 볼 수 있습니다.",
          }),
        });
        await wait(550);
        if (sent.ok) requests += 1;
        else {
          await release(id);
          failed.push("review-request");
          await recordMailFailure({
            kind: "demoday-review-request",
            to_email: to,
            name: String(judge.name ?? ""),
            reason: sent.error,
          });
        }
      }
    }

    /* 4) 공개 알림 */
    for (const round of rounds) {
      if (!round.published_at) continue;
      if (now - new Date(round.published_at as string).getTime() > PUBLISH_WINDOW_MS) continue;
      const n = round.number as number;
      const picked = round.is_selection
        ? teams.find((t) => t.id === round.selected_team_id)
        : undefined;
      const selection = `${Math.ceil(n / 2)}차 선정`;

      for (const m of members) {
        const to = accountMail.get(m.profile_id as string) ?? m.email;
        if (!validEmail(to)) continue;
        if (already(n, "published", to.trim().toLowerCase())) continue;
        if (dry) {
          published += 1;
          continue;
        }
        const id = await claim(n, "published", to.trim().toLowerCase());
        if (!id) continue;

        const sent = await send({
          to: to.trim(),
          replyTo: REPLY_TO,
          subject: `[NEXT] ${n}회차 평가가 공개되었습니다${picked ? ` · ${selection} ${teamLabel(picked)}` : ""}`,
          html: shell({
            title: `${n}회차 평가가 공개되었습니다`,
            lead: `${esc(m.name)}님, ${n}회차 위클리 트래커의 평가가 공개되었습니다. 결과 화면에서 ${teams.length}팀의 글과 평가를 볼 수 있습니다.`,
            middle:
              (picked ? rows([[selection, teamLabel(picked)]]) : "") +
              link(`${SITE}/members/demoday/tracker?round=${n}`, "결과 보기"),
            note: "회차의 평가가 공개되면 팀원에게 자동으로 보내는 메일입니다.",
          }),
        });
        await wait(550);
        if (sent.ok) published += 1;
        else {
          await release(id);
          failed.push("published");
          await recordMailFailure({
            kind: "demoday-published",
            to_email: to.trim(),
            name: String(m.name ?? ""),
            reason: sent.error,
          });
        }
      }
    }

    /*
       예약 작업이 돌 때는 가입 승인 메일(lib/memberMailSweep.ts)도 함께 챙긴다. 그쪽은
       평소에 신청한 사람과 승인한 운영진의 브라우저가 부르는데, 창을 일찍 닫으면 빠질 수
       있다. 예약 작업을 따로 늘리지 않고 여기에 얹는다. 그쪽이 실패해도 데모데이 알림의
       결과는 그대로 돌려준다.
    */
    let signups: Awaited<ReturnType<typeof sweepMemberMail>> | null = null;
    if (from === "cron") {
      signups = await sweepMemberMail({ dry }).catch((e) => {
        console.error("[demoday/mail] member sweep", e);
        return null;
      });
    }

    // 주소는 돌려주지 않는다. 몇 통이 갔는지만 알린다.
    return res
      .status(200)
      .json({
        ok: true,
        dry,
        autoSubmitted,
        reminders,
        notices,
        requests,
        published,
        failed: failed.length,
        signups,
      });
  } catch (e) {
    console.error("[demoday/mail]", e);
    return res.status(502).json({ error: "mail run failed" });
  }
}
