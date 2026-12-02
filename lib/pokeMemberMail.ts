import { createClient } from "lib/supabase/client";

/**
 * 가입 승인 메일을 지금 보내게 서버를 한 번 부른다.
 *
 * 신청서를 낸 직후(운영진에게 승인 요청)와 운영진이 승인한 직후(본인에게 승인 완료)에
 * 부른다. 무엇을 누구에게 보낼지는 서버가 정한다(pages/api/members/mail.ts). 여기서는
 * "살펴봐 달라" 고만 한다. 실패해도 화면에 올리지 않는다 - 신청과 승인은 이미 끝났고,
 * 하루 두 번 도는 예약 작업이 빠진 메일을 다시 챙긴다.
 */
export async function pokeMemberMail() {
  try {
    const { data } = await createClient().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch("/api/members/mail", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      // 누른 뒤 곧바로 화면을 떠나도 요청이 끝까지 가게 한다.
      keepalive: true,
    });
  } catch {
    // 조용히 넘어간다. 이유는 위에 적었다.
  }
}
