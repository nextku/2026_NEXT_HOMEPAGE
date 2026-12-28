"use client";

import { useSyncExternalStore } from "react";

import s from "./Countdown.module.css";

/**
 * 행사까지 남은 시간. 1초마다 숫자만 바뀐다(굴리거나 깜빡이지 않는다, DESIGN.md 6).
 * 서버에서는 지금 시각을 모르므로 자리만 잡아 두고, 브라우저에서 채운다.
 */

const subscribe = (tick: () => void) => {
  const id = window.setInterval(tick, 1000);
  return () => window.clearInterval(id);
};
const now = () => Math.floor(Date.now() / 1000);
const unknown = () => null;

const two = (n: number) => String(n).padStart(2, "0");

export function Countdown({ to }: { to: string }) {
  const seconds = useSyncExternalStore(subscribe, now, unknown);
  const left = seconds === null ? null : Math.floor(new Date(to).getTime() / 1000) - seconds;

  if (left !== null && left <= 0) {
    return <span className={s.done}>출항했습니다</span>;
  }

  const days = left === null ? "--" : String(Math.floor(left / 86400));
  const clock =
    left === null
      ? "--:--:--"
      : `${two(Math.floor((left % 86400) / 3600))}:${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;

  return (
    <span className={s.root}>
      {/* 읽는 프로그램에는 날 수만 말한다. 초마다 읽어 주면 방해가 된다. */}
      <span className="sr-only">{left === null ? "" : `${days}일 남았습니다`}</span>
      <span aria-hidden className={s.row}>
        <span className={`${s.num} display`}>{days}</span>
        <span className={s.unit}>일</span>
        <span className={`${s.num} display`}>{clock}</span>
      </span>
    </span>
  );
}
