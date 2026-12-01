import React, { useEffect, useRef, useState } from "react";

/**
 * 움직임을 거드는 작은 부품들. 규칙은 styles/demoday/motion.ts 와 DESIGN.md 10.
 */

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 숫자가 올라가며 멈춘다. 점수, 낸 팀 수처럼 "결과" 인 숫자에만 쓴다.
 * 날짜나 번호처럼 원래 정해진 숫자에는 쓰지 않는다 - 세는 것이 아니다.
 */
export function CountUp({
  value,
  digits = 0,
  durationMs = 700,
}: {
  value: number;
  /** 소수 자릿수. */
  digits?: number;
  durationMs?: number;
}) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  const started = useRef(false);

  useEffect(() => {
    if (reduced()) {
      setShown(value);
      return;
    }
    // 처음에는 0 에서, 그 뒤로는 보이던 값에서 새 값으로 간다.
    const start = started.current ? from.current : 0;
    started.current = true;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - t0) / durationMs, 1);
      // 끝에서 느려진다.
      const eased = 1 - Math.pow(1 - p, 3);
      const next = start + (value - start) * eased;
      from.current = next;
      setShown(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  return <>{shown.toFixed(digits)}</>;
}

/**
 * 화면에 들어올 때 한 번 나타난다. 접힌 아래쪽 구역에 쓴다.
 * data-shown 이 붙으면 보이는 것이다. 모양은 쓰는 쪽의 스타일이 정한다:
 *   opacity: 0; transform: translateY(14px); transition: ...;
 *   &[data-shown] { opacity: 1; transform: none; }
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    if (reduced() || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      // 화면 아래 끝에 걸치자마자가 아니라 조금 들어온 뒤에.
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return { ref, shown, props: { ref, "data-shown": shown ? "" : undefined } };
}
