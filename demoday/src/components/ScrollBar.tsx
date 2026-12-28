"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * 왼쪽에 선 시간 띠. 이 덩어리가 화면 가운데를 지나간 만큼 주황 띠가 차오른다(scaleY).
 * 스크롤은 읽기만 한다. 줄어든 움직임 설정이면 처음부터 다 차 있다.
 */
export function ScrollBar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const bar = fill.current;
    if (!el || !bar) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      bar.style.transform = "none";
      return;
    }
    let raf = 0;
    let visible = false;
    const update = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - box.top) / box.height));
      bar.style.transform = `scaleY(${t.toFixed(4)})`;
    };
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onScroll();
    });
    io.observe(el);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className="relative pl-6 md:pl-12">
      <span aria-hidden className="absolute inset-y-1 left-0 w-[3px] bg-line" />
      <span
        ref={fill}
        aria-hidden
        className="absolute inset-y-1 left-0 w-[3px] origin-top scale-y-0 bg-accent will-change-transform"
      />
      {children}
    </div>
  );
}
