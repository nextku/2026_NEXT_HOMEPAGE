"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import { asset } from "@/lib/asset";
import { EVENT } from "@/lib/event";
import { Countdown } from "./Countdown";
import { DotWord } from "./DotWord";
import { Signup } from "./Signup";
import s from "./Hero.module.css";

/**
 * 표지. SHIP 의 I 자리에 로켓이 서 있고, 스크롤을 시작하면 떠난다(DESIGN.md 1, 6).
 *
 * 스크롤은 읽기만 한다. 표지를 지나간 정도를 --p, 로켓이 떠난 정도를 --lift 로 적으면
 * 나머지는 Hero.module.css 가 transform 과 opacity 로 옮긴다. 되돌리면 되돌아온다.
 */

const at = (x: number) => ({ "--at": x }) as CSSProperties;
const nth = (i: number) => ({ "--i": i }) as CSSProperties;

/** 연기 기둥의 가장자리를 흩는 필터. 문서 안의 필터를 가리키므로 스타일시트가 아니라 요소에 직접 건다. */
const rough = (size: "sm" | "lg"): CSSProperties => ({
  filter: `url(#exhaust-rough-${size}) blur(calc(4 * var(--u)))`,
});

/** 양쪽 부스터 노즐의 가로 자리. 로켓 조각(public/ship/body.webp) 폭의 % 다. */
const BOOSTERS = [25.5, 69.6];

export function Hero() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // 표지가 화면 밖이면 불빛과 연기의 루프를 세운다.
    const io = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-off", !entry.isIntersecting);
    });
    io.observe(el);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = reduced.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / (el.offsetHeight * 0.85)));
      el.style.setProperty("--p", p.toFixed(4));
      // 처음에는 천천히, 뒤로 갈수록 빨리 떠난다.
      el.style.setProperty("--lift", Math.pow(p, 1.6).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reduced.addEventListener("change", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduced.removeEventListener("change", onScroll);
    };
  }, []);

  return (
    <section ref={ref} className={s.hero} aria-labelledby="hero-title">
      <div className={s.canvas}>
        <div className={s.scene}>
          <div className={s.words}>
            <p className={s.org}>{EVENT.host}</p>
            <h1 id="hero-title" className={s.title}>
              <span className="sr-only">
                {EVENT.title} {EVENT.concept}
              </span>
              <span aria-hidden className={`${s.lock} display`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 작은 SVG 로고 */}
                <img
                  className={s.lockLogo}
                  src={asset("/next-logo.svg")}
                  alt=""
                  width={151}
                  height={34}
                  draggable={false}
                />
                <span className={s.nth}>15th</span>
              </span>
              <DotWord boot className={s.demo}>
                DEMO DAY
              </DotWord>
            </h1>
            <p className={s.tagline}>
              {EVENT.tagline.replace("\n", " ")}
              <span lang="en">Beyond Ideas, Into Reality.</span>
            </p>
          </div>

          {/* 그림이다. 읽는 프로그램에는 위의 제목이 같은 말을 한다. */}
          <div className={s.stage} aria-hidden>
            {/* 연기 기둥의 가장자리를 구름처럼 흩는 필터. 좁은 화면용과 넓은 화면용 두 벌이다(Hero.module.css 의 .trail). */}
            <svg width="0" height="0" className="absolute">
              <filter id="exhaust-rough-sm" x="-40%" y="-4%" width="180%" height="108%">
                <feTurbulence type="fractalNoise" baseFrequency="0.085 0.03" numOctaves="3" seed="7" />
                <feDisplacementMap in="SourceGraphic" scale="14" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <filter id="exhaust-rough-lg" x="-40%" y="-4%" width="180%" height="108%">
                <feTurbulence type="fractalNoise" baseFrequency="0.05 0.018" numOctaves="3" seed="7" />
                <feDisplacementMap in="SourceGraphic" scale="26" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            </svg>
            <div className={s.art}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 시안 치수대로 놓는 세 겹 사진이라 next/image 의 크기 계산을 쓰지 않는다 */}
              <img className={s.photo} src={asset("/ship/launch.webp")} alt="" draggable={false} fetchPriority="high" />
              <div className={s.glow}>
                <i />
              </div>
              <span className={`${s.letters} display`} style={at(78.75)}>
                <span className={s.letter}>
                  <span className={s.glyph} style={nth(0)}>
                    S
                  </span>
                </span>
                <span className={s.letter}>
                  <span className={s.glyph} style={nth(1)}>
                    H
                  </span>
                </span>
              </span>
              <span className={`${s.letters} display`} style={at(897.01)}>
                <span className={s.letter}>
                  <span className={s.glyph} style={nth(2)}>
                    P
                  </span>
                </span>
              </span>
              {/* 연기의 그림자. 글자 위, 로켓 뒤에 둔다. 연기 조각에 직접 걸면 불기둥 사이로 떨어져 배기를 덮는다. */}
              <div className={`${s.smoke} ${s.smokeShadow}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset("/ship/smoke.webp")} alt="" draggable={false} />
              </div>
              <div className={s.rocket}>
                <div className={s.rocketHit} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.rocketBody} src={asset("/ship/body.webp")} alt="" draggable={false} />
                {/* 배기는 로켓 조각 앞에 선다. 뒤에 두면 조각의 그림자가 연기를 어둡게 덮는다. */}
                <div className={s.exhaust}>
                  {BOOSTERS.map((x) => (
                    <span key={x} className={s.trail} style={{ "--x": `${x}%` } as CSSProperties}>
                      <i style={rough("sm")} />
                      <i style={rough("lg")} />
                    </span>
                  ))}
                  {BOOSTERS.map((x) => (
                    <span key={x} className={s.flame} style={{ "--x": `${x}%` } as CSSProperties}>
                      <i />
                    </span>
                  ))}
                </div>
                <div className={s.glare} />
              </div>
              <div className={s.smoke}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset("/ship/smoke.webp")} alt="" draggable={false} />
              </div>
            </div>
            {/* 그림판의 잘린 끝을 덮는다. 그림판 밖에 두어야 잘리지 않고 끝줄까지 덮는다. */}
            <div className={s.shade} />
          </div>

          <div className={s.when}>
            <p className={`${s.date} display`}>
              <time dateTime={EVENT.startsAt}>{EVENT.dateDisplay}</time>
              <span className={s.sat}>SAT</span>
            </p>
            <p className={s.meta}>
              {EVENT.venue}
              <span>12:30</span>
            </p>
            <div id="hero-cta" className={s.cta}>
              <Signup />
            </div>
          </div>

          <dl className={s.strip}>
            <div className={s.count}>
              <dt>출항까지</dt>
              <dd>
                <Countdown to={EVENT.startsAt} />
              </dd>
            </div>
            <div className={s.wideOnly}>
              <dt>일시</dt>
              <dd>{EVENT.dateLong}</dd>
            </div>
            <div className={s.wideOnly}>
              <dt>장소</dt>
              <dd>{EVENT.venue}</dd>
            </div>
            <div>
              <dt>발표</dt>
              <dd>{EVENT.presenting}</dd>
            </div>
            <div>
              <dt>구성</dt>
              <dd>키노트 · 팀 피칭 · 네트워킹</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
