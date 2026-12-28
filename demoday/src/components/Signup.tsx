import { EVENT } from "@/lib/event";

/**
 * 참관 신청. 이벤터스로 나가는 링크다.
 * 주소가 아직 없으면 버튼을 그리지 않고 글자로 알린다(누를 수 없는 버튼은 두지 않는다).
 */
export function Signup({ nav = false }: { nav?: boolean }) {
  if (!EVENT.registrationUrl) {
    return <p className="soon">{nav ? "신청 준비 중" : "참관 신청은 추후 안내드립니다."}</p>;
  }
  return (
    <a
      className={`btn squircle${nav ? " btn-nav" : ""}`}
      href={EVENT.registrationUrl}
      data-track="signup"
      target="_blank"
      rel="noopener noreferrer"
    >
      참관 신청
      <span aria-hidden className="btn-arrow">
        ↗
      </span>
      <span className="sr-only">(이벤터스, 새 창)</span>
    </a>
  );
}
