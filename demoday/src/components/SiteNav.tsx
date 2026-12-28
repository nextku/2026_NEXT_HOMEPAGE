"use client";

import { asset } from "@/lib/asset";
import { glideTo } from "@/lib/glide";
import { useEffect, useRef, useState } from "react";

import { Signup } from "./Signup";
import s from "./SiteNav.module.css";

/** 내비에 올리는 구역. id 는 구역의 id, wide 는 넓은 화면에서만 보이는 것. */
const LINKS = [
  { id: "keynote", label: "키노트" },
  { id: "program", label: "타임테이블" },
  { id: "teams", label: "참가 팀" },
  { id: "judges", label: "심사위원", wide: true },
  { id: "visit", label: "오시는 길", wide: true },
];

/**
 * 위쪽 내비. 로고, 구역의 링크(넓은 화면만), 참관 신청.
 *
 * - 지금 읽는 구역의 링크가 밝아지고, 그 아래로 주황 눈금이 미끄러져 온다.
 *   링크에 마우스나 초점이 오면 눈금이 먼저 그리로 간다.
 * - 페이지 안 링크를 누르면 점프하지 않고 그 자리까지 간다(lib/glide.ts).
 * - 넓은 화면에서 표지의 신청 버튼이 보이는 동안 내비의 신청은 글자만이다.
 *   표지의 버튼이 화면을 떠나면 내비의 것이 채워진다(채운 버튼은 늘 하나, DESIGN.md 3).
 */
export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [quiet, setQuiet] = useState(true);
  const [here, setHere] = useState<string | null>(null);
  const [aim, setAim] = useState<string | null>(null);

  const links = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);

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

    // 지금 읽는 구역: 화면 위에서 40% 높이의 줄에 걸린 구역. 걸린 것이 없으면 아무것도 켜지 않는다.
    const on = new Set<string>();
    const spy = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) on.add(e.target.id);
          else on.delete(e.target.id);
        }
        setHere(LINKS.find((l) => on.has(l.id))?.id ?? null);
      },
      { rootMargin: "-40% 0px -60% 0px" },
    );
    for (const l of LINKS) {
      const el = document.getElementById(l.id);
      if (el) spy.observe(el);
    }

    // 페이지 안 링크는 어디에 있든 같은 방식으로 간다.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
      const id = a?.getAttribute("href")?.slice(1);
      if (!id || !glideTo(id)) return;
      e.preventDefault();
      history.pushState(null, "", id === "top" ? location.pathname + location.search : `#${id}`);
    };
    document.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
      io.disconnect();
      spy.disconnect();
    };
  }, []);

  // 눈금의 자리. 가리키는 링크(마우스나 초점)가 있으면 그리로, 없으면 지금 읽는 구역으로.
  const at = aim ?? here;
  useEffect(() => {
    const box = links.current;
    const dot = mark.current;
    if (!box || !dot) return;
    const place = () => {
      const a = at ? box.querySelector<HTMLElement>(`a[href="#${at}"]`) : null;
      if (!a || !a.offsetParent) {
        dot.style.opacity = "0";
        return;
      }
      dot.style.opacity = "1";
      dot.style.transform = `translate3d(${a.offsetLeft + a.offsetWidth / 2}px, 0, 0)`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [at]);

  return (
    <header className={s.nav} data-scrolled={scrolled ? "" : undefined}>
      <a href="#top" className={s.logo} aria-label="NEXT 15기 데모데이, 맨 위로">
        {/* eslint-disable-next-line @next/next/no-img-element -- 작은 SVG 로고 */}
        <img src={asset("/next-logo.svg")} alt="" width={98} height={22} />
      </a>
      <div className={s.right}>
        <nav
          ref={links}
          aria-label="구역"
          className={s.links}
          onPointerLeave={() => setAim(null)}
          onBlur={() => setAim(null)}
        >
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              data-wide={l.wide ? "" : undefined}
              aria-current={here === l.id ? "location" : undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && setAim(l.id)}
              onFocus={() => setAim(l.id)}
            >
              {l.label}
            </a>
          ))}
          <span ref={mark} className={s.mark} data-here={at === here ? "" : undefined} aria-hidden />
        </nav>
        <div data-quiet={quiet ? "" : undefined}>
          <Signup nav />
        </div>
      </div>
    </header>
  );
}
