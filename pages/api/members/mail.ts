import { timingSafeEqual } from "crypto";

/*
   "next" 가 아니라 "next/types" 에서 가져온다. 저장소 뿌리에 next.d.ts 가 있어서
   타입 검사기가 "next" 를 그 파일로 읽는다(pages/api/demoday/mail.ts 와 같은 이유).
*/
import type { NextApiRequest, NextApiResponse } from "next/types";

import { memberMailReady, sweepMemberMail } from "lib/memberMailSweep";

/**
 * 가입 승인 메일을 보내게 하는 자리.
 *
 * 부르는 곳은 셋이다.
 *   - 신청서를 낸 사람의 브라우저(운영진에게 "승인 요청" 이 간다)
 *   - 승인을 누른 운영진의 브라우저(본인에게 "승인 완료" 가 간다)
 *   - 하루 두 번 도는 예약 작업(빠진 것을 챙긴다. 데모데이 알림과 함께 돈다)
 *
 * 로그인한 사람이면 누구나 부를 수 있다. 승인 전인 신청자도 불러야 하기 때문이다.
 * 그래도 되는 이유: 이 자리는 요청에서 아무것도 받지 않는다. 누구에게 무엇을 보낼지는
 * 서버가 DB 를 보고 정하고(lib/memberMailSweep.ts), 한 번 보낸 것은 다시 보내지 않는다.
 * 부르는 사람이 할 수 있는 일은 "지금 한 번 살펴봐 달라" 뿐이다.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

async function allowed(req: NextApiRequest) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return false;

  const secret = process.env.CRON_SECRET;
  if (secret && same(token, secret)) return true;

  // 토큰은 Supabase 에 물어 확인한다. 꾸민 토큰은 여기서 걸린다.
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: PUBLIC_KEY as string, Authorization: `Bearer ${token}` },
  }).catch(() => null);
  if (!who?.ok) return false;
  const user = (await who.json().catch(() => null)) as { id?: string } | null;
  return !!user?.id && /^[0-9a-f-]{36}$/i.test(user.id);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  }
  if (!SUPABASE_URL || !PUBLIC_KEY || !memberMailReady()) {
    return res.status(500).json({ error: "server not configured" });
  }
  // 무엇이 틀렸는지는 알려주지 않는다.
  if (!(await allowed(req))) return res.status(401).json({ error: "unauthorized" });

  // ?dry=1 이면 보내지 않고 몇 통이 나갈지만 센다.
  const dry = req.query.dry !== undefined;
  try {
    const result = await sweepMemberMail({ dry });
    // 주소와 이름은 돌려주지 않는다. 몇 통인지만 알린다.
    return res.status(200).json({ ok: true, dry, ...result });
  } catch (e) {
    console.error("[members/mail]", e);
    return res.status(502).json({ error: "mail run failed" });
  }
}
