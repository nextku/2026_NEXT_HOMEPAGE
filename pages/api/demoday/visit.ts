/*
   "next" 가 아니라 "next/types" 에서 가져온다. 저장소 뿌리에 next.d.ts 가 있어서
   타입 검사기가 "next" 를 그 파일로 읽는다(pages/api/demoday/mail.ts 와 같은 이유).
*/
import type { NextApiRequest, NextApiResponse } from "next/types";

/**
 * 데모데이 공개 사이트(demoday/, www.next-ku.com/demoday)의 방문·스크롤·클릭 기록을
 * 받는 자리.
 *
 * 그 사이트는 따로 빌드되고 Supabase 키를 갖지 않는다. 방문자에게는 이 홈페이지와
 * 같은 주소라 여기를 그대로 부를 수 있고, 여기가 log_demoday_site() 로 넘긴다
 * (supabase/migrations/0042_demoday_site_events.sql).
 *
 * 누구나 부를 수 있다. 로그인하지 않은 방문자도 세야 하기 때문이다. 그래도 되는
 * 이유: 받는 값은 DB 함수가 다시 검사하고(이름은 목록에 있는 것만, 나머지는 짧은
 * 영문 토막만), 한 브라우저가 일 분에 보낼 수 있는 줄 수에 한도가 있고, 시각은
 * 서버가 정한다. 요청의 IP 는 읽지도 저장하지도 않는다.
 *
 * 기록에 실패해도 늘 204 를 준다. 통계 때문에 사이트의 콘솔에 오류가 쌓이면 안 된다.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** 우리 사이트에서 온 요청인가. 다른 사이트가 이 주소를 심어 숫자를 부풀리지 못하게 한다. */
function fromOurSite(req: NextApiRequest) {
  const origin = req.headers.origin;
  if (!origin) return true; // sendBeacon 과 같은 출처 요청은 Origin 을 안 붙이기도 한다
  try {
    const host = new URL(origin).hostname;
    return (
      host === "www.next-ku.com" ||
      host === "next-ku.com" ||
      host === "localhost" ||
      host === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

const text = (v: unknown, max: number) =>
  typeof v === "string" && v.length > 0 && v.length <= max ? v : null;

async function rpc(fn: string, args: Record<string, unknown>) {
  await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: PUBLIC_KEY as string,
      Authorization: `Bearer ${PUBLIC_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  }).catch(() => null);
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  if (!SUPABASE_URL || !PUBLIC_KEY || !fromOurSite(req))
    return res.status(204).end();

  // sendBeacon 은 글자로 보낸다(text/plain). 그때는 여기서 풀어 읽는다.
  let body: unknown = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(204).end();
    }
  }
  if (!body || typeof body !== "object") return res.status(204).end();
  const b = body as Record<string, unknown>;

  const session = text(b.s, 64);
  const internal = b.i === true;
  // 줄마다 이름·자리·내용 세 칸만 넘긴다. 그 밖에 실려 온 것은 버린다.
  const events = (Array.isArray(b.e) ? b.e.slice(0, 40) : [])
    .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
    .map((e) => ({ n: text(e.n, 24), p: text(e.p, 24), d: text(e.d, 24) }))
    .filter((e) => e.n);

  const jobs: Promise<void>[] = [];
  if (events.length > 0) {
    jobs.push(
      rpc("log_demoday_site", {
        p_session: session,
        p_device: text(b.d, 12),
        p_source: text(b.src, 200),
        p_campaign: text(b.c, 200),
        p_internal: internal,
        p_events: events,
      }),
    );
  }
  // 지금 보고 있는 사람(운영진 화면의 "지금" 수)에 데모데이 방문자도 넣는다.
  if (b.ping === true && session) {
    jobs.push(
      rpc("ping_presence", {
        p_session: session,
        p_path: "/demoday",
        p_internal: internal,
      }),
    );
  }
  await Promise.all(jobs);

  return res.status(204).end();
}
