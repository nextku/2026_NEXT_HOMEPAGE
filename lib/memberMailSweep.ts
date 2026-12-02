import { esc, recordMailFailure, rows, sendMail, shell } from "lib/mail";

/**
 * 가입 승인 메일: 보낼 것을 찾아 보낸다(서버에서만 쓴다).
 *
 * 두 가지다.
 *   request  - 승인을 기다리는 신청이 있으면 운영진에게 한 통
 *   approved - 운영진이 방금 승인한 사람에게 한 통
 *
 * 무엇을 보낼지를 부르는 쪽이 정하지 않는다. 부르면 "보내야 하는데 아직 안 보낸 것" 을
 * DB 에서 찾아 보낸다. 그래서 누가 몇 번을 불러도 같은 메일이 두 번 가지 않고, 받는
 * 사람과 내용을 요청으로 바꿀 수 없다. 데모데이 알림(pages/api/demoday/mail.ts)과 같은
 * 방식이다.
 *
 * 두 번 보내지 않는 방법: 보내기 전에 member_mail_log 에 먼저 적는다(0036). (사람, 종류)
 * 가 겹치지 못해서, 동시에 불려도 적는 데 성공한 쪽만 보낸다. 실패하면 적은 줄을 지운다.
 */

const SITE = "https://www.next-ku.com";
const REPLY_TO = "nextku.contact@gmail.com";

/** 승인 메일은 승인한 지 이만큼 안 된 사람에게만 보낸다. 예전에 승인된 사람에게 뒤늦게 가면 안 된다. */
const APPROVED_WINDOW_MS = 72 * 3600_000;

/**
 * 하루에 운영진에게 보내는 승인 요청의 상한. 가입은 누구나 할 수 있어서, 계정을 여러 개
 * 만들어 신청을 쏟아 내면 운영진의 메일함이 찬다. 넘으면 그날은 더 보내지 않는다 -
 * 신청 자체는 운영 화면에 그대로 쌓인다.
 */
const REQUEST_CAP_PER_DAY = 30;

type Row = Record<string, unknown>;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

export const memberMailReady = () => !!SUPABASE_URL && !!SERVICE_KEY;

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

const validEmail = (v: unknown): v is string =>
  typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** 제목과 본문에 넣을 한 줄 글. 줄바꿈과 제어 문자를 빼고 길이를 자른다(신청자가 적은 값이다). */
const line = (v: unknown, max: number) =>
  String(v ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const link = (href: string, label: string) =>
  `<p style="margin:22px 0 0;font-size:15px;"><a href="${esc(href)}" style="color:#17150F;font-weight:700;">${esc(label)}</a></p>`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 한 통 보낸다. 던지지 않는다(던지면 먼저 적어 둔 기록이 남아 다시는 나가지 않는다). */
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

/** 보내기 전에 먼저 적는다. 적는 데 성공하면 그 줄의 id 를, 이미 있으면 null 을 준다. */
async function claim(profileId: string, kind: "request" | "approved") {
  const made = await rest("member_mail_log?on_conflict=profile_id,kind", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ profile_id: profileId, kind }),
  });
  return made[0] ? String(made[0].id) : null;
}

async function release(id: string) {
  await rest(`member_mail_log?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
    () => undefined,
  );
}

const kstDay = (ms: number) => Math.floor((ms + 9 * 3600_000) / 86_400_000);

export async function sweepMemberMail({ dry = false }: { dry?: boolean } = {}) {
  const now = Date.now();
  const since = new Date(now - APPROVED_WINDOW_MS).toISOString();

  const [pending, approved, staff, log] = await Promise.all([
    rest("profiles?select=id,email,name,generation,department&status=eq.pending"),
    // 운영진이 직접 승인한 사람만. 명단에 있어 가입과 동시에 승인된 사람은 reviewed_by 가 없다.
    rest(
      `profiles?select=id,email,name,generation&status=eq.approved&reviewed_by=not.is.null&reviewed_at=gte.${encodeURIComponent(since)}`,
    ),
    rest("profiles?select=email&status=eq.approved&or=(role.eq.admin,is_owner.eq.true)"),
    rest("member_mail_log?select=id,profile_id,kind,created_at"),
  ]);

  // 신청서를 낸 사람만 센다. 가입만 하고 이름 · 학과를 아직 안 적은 계정은 신청이 아니다.
  const asking = pending.filter((p) => line(p.name, 20) && line(p.department, 40));
  const askingIds = new Set(asking.map((p) => p.id as string));

  /*
     대기가 끝난 사람의 request 기록은 지운다. 거절된 뒤 다시 신청하면 운영진에게 다시
     알려야 하는데, 기록이 남아 있으면 "이미 보낸 것" 이 되어 나가지 않는다.
  */
  const stale = log.filter((l) => l.kind === "request" && !askingIds.has(l.profile_id as string));
  if (!dry && stale.length > 0) {
    await rest(`member_mail_log?id=in.(${stale.map((l) => l.id).join(",")})`, {
      method: "DELETE",
    }).catch(() => undefined);
  }

  const done = new Set(log.map((l) => `${l.profile_id}|${l.kind}`));
  const staffMails = Array.from(
    new Set(staff.map((p) => p.email).filter(validEmail).map((e) => e.trim())),
  );
  let sentToday = log.filter(
    (l) => l.kind === "request" && kstDay(new Date(l.created_at as string).getTime()) === kstDay(now),
  ).length;

  let requests = 0;
  let approvals = 0;
  let failed = 0;

  /* 1) 승인 요청 → 운영진 */
  if (staffMails.length > 0) {
    for (const p of asking) {
      if (done.has(`${p.id}|request`)) continue;
      if (sentToday >= REQUEST_CAP_PER_DAY) break;
      if (dry) {
        requests += 1;
        continue;
      }
      const id = await claim(p.id as string, "request");
      if (!id) continue;
      sentToday += 1;

      const who = `${p.generation ? `${p.generation}기 ` : ""}${line(p.name, 20)}`;
      const sent = await send({
        to: staffMails,
        replyTo: REPLY_TO,
        subject: `[NEXT] 학회원 승인 요청: ${who}`,
        html: shell({
          title: "학회원 승인 요청이 들어왔습니다",
          lead: `${esc(who)}님이 학회원 승인을 신청했습니다. 운영 화면에서 확인한 뒤 승인하거나 거절해 주세요.`,
          middle:
            rows([
              ["이름", who],
              ["학과", line(p.department, 40)],
              ["메일", line(p.email, 120)],
            ]) + link(`${SITE}/admin`, "운영 화면 열기"),
          note: "가입 신청이 들어오면 운영진에게 자동으로 보내는 메일입니다. 등록해 둔 메일과 다른 주소로 가입한 학회원일 수 있으니, 이름이 명단과 같은지 보고 승인해 주세요.",
        }),
      });
      if (sent.ok) requests += 1;
      else {
        await release(id);
        failed += 1;
        await recordMailFailure({
          kind: "member-request",
          to_email: "staff",
          name: who,
          reason: sent.error,
        });
      }
      await wait(550);
    }
  }

  /* 2) 승인 완료 → 본인 */
  for (const p of approved) {
    if (done.has(`${p.id}|approved`)) continue;
    if (!validEmail(p.email)) continue;
    if (dry) {
      approvals += 1;
      continue;
    }
    const id = await claim(p.id as string, "approved");
    if (!id) continue;

    const name = line(p.name, 20) || "학회원";
    const sent = await send({
      to: p.email.trim(),
      replyTo: REPLY_TO,
      subject: "[NEXT] 학회원 승인이 완료되었습니다",
      html: shell({
        title: "학회원 승인이 완료되었습니다",
        lead: `${esc(name)}님, 학회원 승인이 완료되었습니다. 지금부터 학회원 공간을 이용할 수 있습니다.`,
        middle: link(`${SITE}/members`, "학회원 공간 열기"),
        note: "운영진이 가입을 승인하면 자동으로 보내는 메일입니다.",
      }),
    });
    if (sent.ok) approvals += 1;
    else {
      await release(id);
      failed += 1;
      await recordMailFailure({
        kind: "member-approved",
        to_email: p.email.trim(),
        name,
        reason: sent.error,
      });
    }
    await wait(550);
  }

  return { requests, approvals, failed };
}
