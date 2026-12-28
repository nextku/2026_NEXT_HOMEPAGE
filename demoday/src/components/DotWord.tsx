"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * 점으로 찍은 큰 글자. 모양과 움직임은 globals.css 의 .dots 에 있다.
 * 여기서는 두 가지만 한다: 화면 밖이면 빛줄기를 세우고, 마우스가 지나가는 자리를 적는다.
 * 장식이라 읽는 프로그램에는 감춘다. 같은 말은 곁의 제목이 한다.
 */
export function DotWord({ children, className, boot }: { children: ReactNode; className?: string; boot?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 글자 자신은 켜지는 동안 clip-path 로 가려져 있어, 그것을 보면 "화면 밖"으로 읽힌다. 부모를 본다.
    const io = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-off", !entry.isIntersecting);
    });
    io.observe(el.parentElement ?? el);

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${Math.round(e.clientX - box.left)}px`);
      el.style.setProperty("--my", `${Math.round(e.clientY - box.top)}px`);
    };
    const leave = () => {
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <span ref={ref} aria-hidden className={`dots display${boot ? " dots-boot" : ""}${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}
