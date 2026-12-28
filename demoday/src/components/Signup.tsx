"use client";

import { useSyncExternalStore } from "react";

import { EVENT, SIGNUP_BY_SOURCE, SOURCE_ALIAS } from "@/lib/event";

const CHANNEL_KEY = "demoday_channel";

/**
 * 이 방문의 신청 주소. 들어올 때의 utm_source 로 고르고, 탭을 닫을 때까지 기억한다
 * (구역 링크를 눌러 주소가 바뀌어도 같은 채널로 나가게).
 */
function signupUrl() {
  let source = new URLSearchParams(window.location.search).get("utm_source")?.toLowerCase() ?? "";
  try {
    if (source) sessionStorage.setItem(CHANNEL_KEY, source);
    else source = sessionStorage.getItem(CHANNEL_KEY) ?? "";
  } catch {
    // 저장소를 못 쓰면 주소에 있는 값만 쓴다.
  }
  return SIGNUP_BY_SOURCE[SOURCE_ALIAS[source] ?? source] ?? EVENT.registrationUrl;
}

const never = () => () => {};

/**
 * 참관 신청. 이벤터스로 나가는 링크다.
 * 주소가 아직 없으면 버튼을 그리지 않고 글자로 알린다(누를 수 없는 버튼은 두지 않는다).
 * 서버가 그린 주소는 기본 주소이고, 브라우저에서 유입 경로에 맞는 주소로 바뀐다.
 */
export function Signup({ nav = false }: { nav?: boolean }) {
  const href = useSyncExternalStore(never, signupUrl, () => EVENT.registrationUrl);

  if (!EVENT.registrationUrl) {
    return <p className="soon">{nav ? "신청 준비 중" : "참관 신청은 추후 안내드립니다."}</p>;
  }
  return (
    <a
      className={`btn squircle${nav ? " btn-nav" : ""}`}
      href={href}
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
