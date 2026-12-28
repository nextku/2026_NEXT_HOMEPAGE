"use client";

import { useEffect, useRef } from "react";

/**
 * 바닥의 별. 화면에 붙은 캔버스 한 장이다(DESIGN.md 6).
 *
 * - 세 깊이의 별이 아래로 천천히 흐른다(올라가는 중이라는 뜻).
 * - 스크롤은 읽기만 한다. 스크롤한 만큼 깊이에 따라 느리게 따라오고, 빠르면 세로로 길어진다.
 * - 7~15초에 한 번 별똥별이 지나간다.
 * - 탭이 가려지면 멈춘다. 줄어든 움직임 설정이면 한 장만 그린다.
 */

type Star = { x: number; y: number; z: number; r: number; a: number; tw: number; ph: number; warm: boolean };
type Meteor = { x: number; y: number; born: number };

const METEOR_MS = 700;
const METEOR_LEN = 150;

/** 같은 씨앗이면 같은 하늘이 나온다. 폭이 바뀔 때만 다시 뿌린다. */
function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function StarField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#fff";

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let raf = 0;
    let last = 0;
    let lastScroll = window.scrollY;
    let speed = 0; // 스크롤 빠르기(px/s), 부드럽게 따라간다
    let meteor: Meteor | null = null;
    let nextMeteor = performance.now() + 4000 + Math.random() * 5000;

    const resize = () => {
      const nw = canvas.clientWidth;
      const nh = canvas.clientHeight;
      // 주소창이 접히며 높이만 조금 바뀔 때는 하늘을 다시 뿌리지 않는다.
      if (nw === w && Math.abs(nh - h) < 160) return;
      w = nw;
      h = nh;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rand = mulberry32(15);
      const count = Math.max(70, Math.min(260, Math.round((w * h) / 6500)));
      stars = Array.from({ length: count }, () => {
        const z = 0.25 + rand() * 0.75;
        return {
          x: rand() * w,
          y: rand() * h,
          z,
          r: 0.35 + z * z * 1.05,
          a: 0.25 + z * 0.6,
          tw: 0.6 + rand() * 1.8,
          ph: rand() * Math.PI * 2,
          warm: rand() < 0.07,
        };
      });
      if (reduced.matches) paint(0, 0);
    };

    const paint = (now: number, streak: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const twinkle = reduced.matches ? 1 : 0.72 + 0.28 * Math.sin((now / 1000) * s.tw + s.ph);
        ctx.globalAlpha = s.a * twinkle;
        ctx.fillStyle = s.warm ? accent : "#fff";
        const len = streak * s.z;
        if (len > 1.5) {
          ctx.fillRect(s.x - s.r * 0.5, s.y - len / 2, s.r, len);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const paintMeteor = (now: number) => {
      if (!meteor) {
        if (now < nextMeteor) return;
        meteor = { x: w * (0.3 + Math.random() * 0.65), y: h * (0.05 + Math.random() * 0.35), born: now };
      }
      const t = (now - meteor.born) / METEOR_MS;
      if (t >= 1) {
        meteor = null;
        nextMeteor = now + 7000 + Math.random() * 8000;
        return;
      }
      // 왼쪽 아래로 떨어진다. 머리가 밝고 꼬리가 풀린다.
      const travel = 260 * (1 - (1 - t) * (1 - t));
      const hx = meteor.x - travel * 0.82;
      const hy = meteor.y + travel * 0.57;
      const tail = METEOR_LEN * Math.min(1, t * 3);
      const tx = hx + tail * 0.82;
      const ty = hy - tail * 0.57;
      const grad = ctx.createLinearGradient(hx, hy, tx, ty);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, t)) ** 0.6;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;

      const scroll = window.scrollY;
      const moved = scroll - lastScroll;
      lastScroll = scroll;
      const instant = dt > 0 ? Math.abs(moved) / dt : 0;
      speed += (instant - speed) * Math.min(1, dt * 10);

      const span = h + 24;
      for (const s of stars) {
        // 늘 아래로 흐르고, 스크롤한 만큼은 깊이에 따라 느리게 위로 따라온다.
        s.y += (5 + 11 * s.z) * dt - moved * (0.04 + 0.2 * s.z);
        s.y = ((((s.y + 12) % span) + span) % span) - 12;
      }

      paint(now, Math.min(30, speed * 0.016));
      paintMeteor(now);
    };

    const start = () => {
      if (raf || reduced.matches || document.hidden) return;
      last = performance.now();
      lastScroll = window.scrollY;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotion = () => {
      stop();
      if (reduced.matches) paint(0, 0);
      else start();
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onMotion);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh w-full"
    />
  );
}
