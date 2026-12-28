"use client";

import { asset } from "@/lib/asset";
import { useEffect, useState } from "react";

import { Signup } from "./Signup";
import s from "./SiteNav.module.css";

/**
 * 위쪽 내비. 로고, 만들어진 구역의 링크(넓은 화면만), 참관 신청.
 *
 * 넓은 화면에서 표지의 신청 버튼이 보이는 동안 내비의 신청은 글자만이다.
 * 표지의 버튼이 화면을 떠나면 내비의 것이 채워진다(채운 버튼은 늘 하나, DESIGN.md 3).
 */
export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [quiet, setQuiet] = useState(true);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const target = document.getElementById("hero-cta");
    const io = new IntersectionObserver(([entry]) => setQuiet(entry.isIntersecting), {
      rootMargin: "-72px 0px 0px 0px",
    });
    if (target) io.observe(target);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  return (
    <header className={s.nav} data-scrolled={scrolled ? "" : undefined}>
      <a href="#top" className={s.logo} aria-label="NEXT 15기 데모데이, 맨 위로">
        {/* eslint-disable-next-line @next/next/no-img-element -- 작은 SVG 로고 */}
        <img src={asset("/next-logo.svg")} alt="" width={98} height={22} />
      </a>
      <div className={s.right}>
        <nav aria-label="구역" className={s.links}>
          <a href="#keynote">키노트</a>
          <a href="#program">타임테이블</a>
          <a href="#teams">참가 팀</a>
        </nav>
        <div data-quiet={quiet ? "" : undefined}>
          <Signup nav />
        </div>
      </div>
    </header>
  );
}
