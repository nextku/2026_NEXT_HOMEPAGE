import React, { forwardRef, useEffect, useId, useImperativeHandle, useRef } from "react";

import {
  STEP,
  createSea,
  step,
  stir,
  surfaceSlope,
  surfaceY,
  type Sea as SeaState,
} from "lib/demoday/sea";
import { NARROW } from "styles/demoday/base";
import * as S from "styles/demoday/sea";

/**
 * 표지의 앞바다와 배.
 *
 * 물리는 lib/demoday/sea.ts 가 하고, 여기는 그것을 화면에 옮긴다.
 *   - 물, 윤슬, 물방울은 캔버스 한 장에 그린다(배보다 앞이라 잠긴 선체가 물에 비쳐 보인다).
 *   - 배는 DOM 이다. 손으로 잡으려면 눌리는 요소여야 하고, 돛은 뒤가 비치는 유리라
 *     캔버스 밖에 있어야 표지의 글자와 해가 그대로 비친다. 자리와 기울기만 매 장면
 *     transform 으로 적는다.
 *   - 눈금도 여기서 움직인다. 물결의 기울기만큼 좌우로 일렁이고(물 아래의 것은 휘어
 *     보인다), 마우스가 짚은 둘레는 솟는다. 한 장면에 한 번만 스타일을 적으려고 모았다.
 *
 * 배는 오늘이다. 놓으면 오늘 눈금 바로 뒤로 돌아가고, 들어올 때는 왼쪽에서 그 자리까지
 * 들어온다. 손으로 잡아 끌거나 들어 올릴 수 있다.
 *
 * 보이지 않을 때(다른 탭, 화면 밖)는 멈춘다. 움직임을 줄이라고 한 사람에게는 잔잔한
 * 한 장면만 그리고 잡히지 않는다.
 */

export type SeaHandle = {
  /** 마우스가 물을 지나갔다. 좌표는 화면 기준, speed 는 가로 속도(px/s). */
  stir: (clientX: number, clientY: number, speed: number) => void;
};

type Props = {
  /** 오늘이 눈금 위에서 어디인가(0~1). */
  today: number;
  /** 눈금들이 든 요소. 오늘 자리를 여기서 잰다. */
  ticks: React.RefObject<HTMLDivElement>;
  /** 마우스가 짚고 있는 눈금 자리(소수). 없으면 null. */
  lens: React.MutableRefObject<number | null>;
  onHold?: (held: boolean) => void;
};

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 정해진 씨앗에서 늘 같은 수가 나오는 난수. 윤슬의 자리가 그릴 때마다 바뀌면 안 된다. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Glint = { u: number; d: number; len: number; speed: number; phase: number; thick: number };

/** 눈금이 짚였을 때 솟는 넓이(눈금 수). */
const LENS = 2.3;

/** 배의 집이 왼쪽 끝에 너무 붙으면 선체가 표지 밖으로 잘린다. 이만큼은 띄운다(배 기준 px). */
const HOME_MIN = 54;

const Sea = forwardRef<SeaHandle, Props>(function Sea({ today, ticks, lens, onHold }, handle) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** 먼바다의 윤슬만 그리는 뒤쪽 장. 날짜 글자와 배보다 뒤에 있어야 해서 따로 둔다. */
  const far = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const gid = `ship${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  /* 물리와 그 둘레의 값. 다시 그리게 하지 않으려고 전부 ref 에 둔다. */
  const world = useRef<{
    sea: SeaState;
    scale: number;
    /** 표지 안에서 캔버스 윗변의 y. */
    top: number;
    width: number;
    height: number;
    canvasH: number;
    horizon: number;
    sunX: number;
    tickLeft: number;
    tickStep: number;
    still: boolean;
  } | null>(null);
  const todayRef = useRef(today);
  todayRef.current = today;
  const onHoldRef = useRef(onHold);
  onHoldRef.current = onHold;

  useImperativeHandle(
    handle,
    () => ({
      stir(clientX, clientY, speed) {
        const w = world.current;
        const field = canvas.current?.parentElement;
        if (!w || !field || w.still) return;
        const rect = field.getBoundingClientRect();
        const x = (clientX - rect.left) / w.scale;
        const y = (clientY - rect.top) / w.scale;
        // 물 가까이를 지날 때만 휘젓는다.
        if (y < w.sea.cfg.level - 22) return;
        stir(w.sea, x, speed / w.scale);
      },
    }),
    [],
  );

  useEffect(() => {
    const cv = canvas.current;
    const farCv = far.current;
    const field = cv?.parentElement;
    const shipEl = wrap.current;
    const bodyEl = body.current;
    if (!cv || !farCv || !field || !shipEl || !bodyEl) return;
    const ctx = cv.getContext("2d");
    const back = farCv.getContext("2d");
    if (!ctx || !back) return;

    const still = reduced();
    const narrow = window.matchMedia(NARROW.replace("@media ", ""));
    let glints: Glint[] = [];
    let lensW = new Float32Array(0);
    let lastKey: string[] = [];
    let ys = new Float32Array(0);
    let dpr = 1;

    /* ── 크기에 맞춰 세상을 다시 짓는다 ─────────────────────────────── */
    const build = (keep?: { ratio: number }) => {
      const dims = narrow.matches ? S.SEA.narrow : S.SEA.wide;
      const width = field.clientWidth;
      const height = field.clientHeight;
      if (width < 40 || height < 40) return;
      const scale = dims.scale;

      const fieldRect = field.getBoundingClientRect();
      const tickRect = ticks.current?.getBoundingClientRect();
      const tickLeft = tickRect ? tickRect.left - fieldRect.left : 44;
      const tickWidth = tickRect ? tickRect.width : width - 88;
      const count = ticks.current?.children.length ?? 2;
      const tickStep = tickWidth / Math.max(count - 1, 1);

      // 배는 오늘 눈금 바로 뒤(왼쪽)에 선다. 뱃머리가 오늘을 가리킨다.
      const homePx = tickLeft + todayRef.current * tickWidth - 48 * scale;
      const home = Math.max(HOME_MIN, homePx / scale);
      const cfg = {
        width: width / scale,
        level: (height - dims.level) / scale,
        floor: height / scale,
        scale,
      };
      // 들어올 때는 왼쪽에서 오늘 자리까지 들어온다. 크기만 바뀐 것이면 있던 자리를 지킨다.
      const start = keep ? keep.ratio * cfg.width : still ? home : Math.max(36, home - 250);
      const sea = createSea(cfg, home, start);
      if (still) for (let i = 0; i < 360; i += 1) step(sea);

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(dims.canvas * dpr);
      farCv.width = cv.width;
      farCv.height = cv.height;

      const random = seeded(20261202);
      glints = Array.from({ length: narrow.matches ? 46 : 96 }, () => ({
        u: random() * 2 - 1,
        d: Math.pow(random(), 0.8),
        len: 5 + 20 * random(),
        speed: 0.9 + 2.3 * random(),
        phase: random() * Math.PI * 2,
        thick: 1 + 1.1 * random(),
      }));
      lensW = new Float32Array(count);
      lastKey = new Array(count).fill("");
      ys = new Float32Array(sea.n);

      world.current = {
        sea,
        scale,
        top: height - dims.canvas,
        width,
        height,
        canvasH: dims.canvas,
        horizon: dims.canvas - dims.horizon,
        sunX: width * dims.sunAt,
        tickLeft,
        tickStep,
        still,
      };
      shipEl.setAttribute("data-ready", "");
    };

    /* ── 그리기 ───────────────────────────────────────────────────── */
    const draw = () => {
      const w = world.current;
      if (!w) return;
      const { sea, scale: sc } = w;
      const t = sea.t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w.width, w.canvasH);
      back.setTransform(dpr, 0, 0, dpr, 0, 0);
      back.clearRect(0, 0, w.width, w.canvasH);

      // 수면의 점들(캔버스 좌표)
      for (let i = 0; i < sea.n; i += 1) ys[i] = surfaceY(sea, i * sea.dx) * sc - w.top;
      const stepX = sea.dx * sc;
      const yAt = (x: number) => {
        const f = Math.min(Math.max(x / stepX, 0), sea.n - 1);
        const i = Math.min(Math.floor(f), sea.n - 2);
        return ys[i] + (ys[i + 1] - ys[i]) * (f - i);
      };
      const level = sea.cfg.level * sc - w.top;

      back.lineCap = "round";

      // 윤슬: 해 아래로 길게 놓인 빛의 조각들. 가까울수록 넓게 퍼지고 굵다.
      const depth = w.canvasH - w.horizon;
      for (const g of glints) {
        const spread = 16 + g.d * g.d * (narrow.matches ? 120 : 190);
        const x = w.sunX + g.u * spread;
        let y = w.horizon + 4 + g.d * (depth - 6);
        // 앞바다에 든 조각은 물결을 따라 오르내린다.
        if (y > level - 4) y += (yAt(x) - level) * 0.7;
        const twinkle = Math.max(0, Math.sin(t * g.speed + g.phase));
        const alpha = (0.1 + 0.62 * twinkle * twinkle) * (0.45 + 0.55 * g.d);
        const len = g.len * (0.5 + g.d);
        back.strokeStyle = `rgba(255, 238, 196, ${alpha.toFixed(3)})`;
        back.lineWidth = g.thick * (0.7 + 0.6 * g.d);
        back.beginPath();
        back.moveTo(x - len / 2, y);
        back.lineTo(x + len / 2, y);
        back.stroke();
      }

      // 배 밑의 그늘. 물 위에 떠 있을 때만, 높이 들수록 옅게.
      const ship = sea.ship;
      const shipX = ship.x * sc;
      const waterAtShip = yAt(shipX);
      const lifted = Math.max(0, waterAtShip - (ship.y * sc - w.top) - 4);
      const shade = Math.max(0, 1 - lifted / (70 * sc));
      if (shade > 0.02) {
        const rx = (46 - 14 * (1 - shade)) * sc;
        const grad = ctx.createRadialGradient(shipX, waterAtShip + 5, 0, shipX, waterAtShip + 5, rx);
        grad.addColorStop(0, `rgba(112, 44, 0, ${(0.3 * shade).toFixed(3)})`);
        grad.addColorStop(1, "rgba(112, 44, 0, 0)");
        ctx.fillStyle = grad;
        ctx.save();
        ctx.translate(shipX, waterAtShip + 5);
        ctx.scale(1, 0.2);
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.restore();
        ctx.fill();
      }

      // 앞바다. 유리처럼 위는 밝고 아래로 갈수록 깊다. 눈금은 그 아래에 비친다.
      const surface = () => {
        ctx.moveTo(0, ys[0]);
        for (let i = 1; i < sea.n - 1; i += 1) {
          const x = i * stepX;
          const mx = x + stepX / 2;
          ctx.quadraticCurveTo(x, ys[i], mx, (ys[i] + ys[i + 1]) / 2);
        }
        ctx.lineTo(w.width, ys[sea.n - 1]);
      };
      const bodyFill = ctx.createLinearGradient(0, level - 12, 0, w.canvasH);
      bodyFill.addColorStop(0, "rgba(255, 236, 204, 0.3)");
      bodyFill.addColorStop(0.22, "rgba(226, 116, 10, 0.3)");
      bodyFill.addColorStop(1, "rgba(150, 58, 0, 0.46)");
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      surface();
      ctx.lineTo(w.width, w.canvasH);
      ctx.lineTo(0, w.canvasH);
      ctx.closePath();
      ctx.fill();

      // 유리의 두께: 수면 바로 아래 옅은 빛의 띠, 그 위에 또렷한 가장자리.
      ctx.save();
      ctx.translate(0, 3.2);
      ctx.strokeStyle = "rgba(255, 250, 238, 0.2)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      surface();
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "rgba(255, 249, 234, 0.92)";
      ctx.lineWidth = 1.6;
      ctx.lineJoin = "round";
      ctx.beginPath();
      surface();
      ctx.stroke();

      // 물마루의 반짝임: 솟은 자리에만 짧게.
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (let i = 2; i < sea.n - 2; i += 1) {
        if (ys[i] < ys[i - 1] && ys[i] <= ys[i + 1]) {
          const rise = (ys[i - 2] + ys[i + 2]) / 2 - ys[i];
          if (rise > 1.1) {
            ctx.beginPath();
            ctx.ellipse(i * stepX, ys[i] + 2.6, Math.min(4 + rise * 1.4, 16), 1, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 뱃머리의 물거품: 빨리 갈 때만.
      const speed = Math.abs(ship.vx) * sc;
      if (ship.wet > 0.1 && speed > 70) {
        const ahead = ship.vx > 0 ? 1 : -1;
        const amount = Math.min(1, (speed - 70) / 420);
        for (let k = 0; k < 6; k += 1) {
          const jitter = Math.sin(t * 31 + k * 2.1);
          const fx = shipX + ahead * (40 + k * 4.5) * sc + jitter * 2;
          const fy = yAt(fx) - 1 - Math.abs(Math.sin(t * 23 + k)) * 3 * amount;
          ctx.fillStyle = `rgba(255, 252, 244, ${(0.75 * amount * (1 - k / 7)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, (2.6 - k * 0.28) * (0.6 + amount), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 물방울
      for (const d of sea.drops) {
        const alpha = Math.max(0, 1 - d.age / d.life);
        ctx.fillStyle = `rgba(255, 248, 232, ${(0.95 * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x * sc, d.y * sc - w.top, d.r * sc, 0, Math.PI * 2);
        ctx.fill();
      }

      // 배
      shipEl.style.transform =
        `translate3d(${(shipX - S.SHIP.cx).toFixed(2)}px, ${(ship.y * sc - S.SHIP.cy).toFixed(2)}px, 0) ` +
        `rotate(${ship.a.toFixed(4)}rad) scale(${sc})`;
      bodyEl.style.transform = `scaleX(${ship.flip.toFixed(3)})`;

      // 눈금: 물결을 따라 일렁이고, 짚은 둘레는 솟는다.
      const list = ticks.current?.children;
      if (list && list.length === lensW.length) {
        const at = lens.current;
        for (let i = 0; i < list.length; i += 1) {
          const el = list[i] as HTMLElement;
          const want = at === null ? 0 : Math.exp(-((i - at) ** 2) / (2 * LENS * LENS));
          lensW[i] += (want - lensW[i]) * 0.2;
          const wgt = lensW[i] < 0.01 ? 0 : lensW[i];
          const kind = el.dataset.kind;
          const gain = kind === "today" ? 0.1 : kind === "due" ? 0.3 : 1.8;
          const slope = w.still ? 0 : surfaceSlope(sea, (w.tickLeft + i * w.tickStep) / sc);
          const sway = Math.max(-2.4, Math.min(2.4, slope * 15));
          const key = `${Math.round(sway * 8)}|${Math.round(wgt * 60)}`;
          if (key === lastKey[i]) continue;
          lastKey[i] = key;
          el.style.transform = `translateX(${sway.toFixed(2)}px) scaleY(${(1 + gain * wgt).toFixed(3)})`;
          if (!kind) el.style.opacity = wgt > 0 ? String(Math.min(1, 0.45 + 0.55 * wgt)) : "";
        }
      }
    };

    /* ── 돌리기 ───────────────────────────────────────────────────── */
    let raf = 0;
    let last = 0;
    let carry = 0;
    let visible = true;
    let odd = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const w = world.current;
      if (!w) return;
      /*
         아무도 건드리지 않고 배도 제자리에 있으면 너울만 남는다. 그때는 한 장면씩 건너
         그린다(1초에 30번). 표지를 켜 둔 채 다른 일을 하는 동안 배터리를 덜 쓴다.
      */
      const ship = w.sea.ship;
      const calm =
        !w.sea.hold &&
        lens.current === null &&
        w.sea.drops.length === 0 &&
        Math.abs(ship.vx) < 4 &&
        Math.abs(ship.vy) < 14 &&
        Math.abs(w.sea.home - ship.x) < 3;
      odd = !odd;
      if (calm && odd) return;
      // 탭을 떠났다 돌아오면 한꺼번에 따라잡지 않는다.
      carry += Math.min((now - last) / 1000, 0.05);
      last = now;
      let n = 0;
      while (carry >= STEP && n < 8) {
        step(w.sea);
        carry -= STEP;
        n += 1;
      }
      if (n === 8) carry = 0;
      draw();
    };
    const start = () => {
      if (raf || still || !visible || document.hidden) return;
      last = performance.now();
      carry = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    build();
    draw();
    start();

    // 서체가 늦게 오면 눈금의 자리가 바뀐다. 크기가 바뀔 때마다 다시 짓는다.
    let widthSeen = field.clientWidth;
    let heightSeen = field.clientHeight;
    const ro = new ResizeObserver(() => {
      const w = world.current;
      if (field.clientWidth === widthSeen && field.clientHeight === heightSeen) return;
      widthSeen = field.clientWidth;
      heightSeen = field.clientHeight;
      build(w ? { ratio: w.sea.ship.x / w.sea.cfg.width } : undefined);
      draw();
    });
    ro.observe(field);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(field);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    /* ── 손으로 잡기 ─────────────────────────────────────────────── */
    const toWorld = (e: PointerEvent) => {
      const w = world.current!;
      const rect = field.getBoundingClientRect();
      return {
        x: Math.min(Math.max((e.clientX - rect.left) / w.scale, 4), w.sea.cfg.width - 4),
        y: Math.min(Math.max((e.clientY - rect.top) / w.scale, 12), w.sea.cfg.floor - 4),
      };
    };
    const down = (e: PointerEvent) => {
      const w = world.current;
      if (!w || w.still || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      shipEl.setPointerCapture(e.pointerId);
      const p = toWorld(e);
      const s = w.sea.ship;
      const cos = Math.cos(-s.a);
      const sin = Math.sin(-s.a);
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      // 어디를 잡았는지 배 기준으로 적어 둔다. 돛 끝을 잡으면 배가 그 아래에 매달린다.
      w.sea.hold = { x: p.x, y: p.y, lx: dx * cos - dy * sin, ly: dx * sin + dy * cos };
      shipEl.setAttribute("data-held", "");
      onHoldRef.current?.(true);
    };
    const move = (e: PointerEvent) => {
      const w = world.current;
      if (!w?.sea.hold) return;
      const p = toWorld(e);
      w.sea.hold.x = p.x;
      w.sea.hold.y = p.y;
    };
    const up = (e: PointerEvent) => {
      const w = world.current;
      if (!w?.sea.hold) return;
      w.sea.hold = null;
      shipEl.removeAttribute("data-held");
      if (shipEl.hasPointerCapture(e.pointerId)) shipEl.releasePointerCapture(e.pointerId);
      onHoldRef.current?.(false);
    };
    shipEl.addEventListener("pointerdown", down);
    shipEl.addEventListener("pointermove", move);
    shipEl.addEventListener("pointerup", up);
    shipEl.addEventListener("pointercancel", up);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      shipEl.removeEventListener("pointerdown", down);
      shipEl.removeEventListener("pointermove", move);
      shipEl.removeEventListener("pointerup", up);
      shipEl.removeEventListener("pointercancel", up);
      world.current = null;
    };
    // 한 번만 세운다. 오늘 자리가 바뀌는 것은 아래 effect 가 맡는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 날짜가 넘어가면 배의 집이 한 칸 옮겨 간다.
  useEffect(() => {
    const w = world.current;
    const field = canvas.current?.parentElement;
    const rect = ticks.current?.getBoundingClientRect();
    if (!w || !field || !rect) return;
    const left = rect.left - field.getBoundingClientRect().left;
    w.sea.home = Math.max(HOME_MIN, (left + today * rect.width - 48 * w.scale) / w.scale);
  }, [today, ticks]);

  return (
    <>
      <S.ShipWrap ref={wrap} aria-hidden>
        <S.ShipBody ref={body}>
          <S.Sails />
          <ShipArt id={gid} />
        </S.ShipBody>
      </S.ShipWrap>
      <S.FarWater ref={far} aria-hidden />
      <S.Water ref={canvas} aria-hidden />
    </>
  );
});

export default Sea;

/**
 * 배의 그림. 3D 아이콘처럼 빛이 왼쪽 위에서 오고, 면마다 밝기가 다르다.
 *
 * 처음에는 선으로만 그린 납작한 유리 배였다. 둘을 같은 화면에 올려 보여 드렸고 대표가
 * 이쪽을 골랐다(2026-12-02). 물리와는 따로다 - 같은 선체 치수 위에 그림만 얹는다.
 *
 * 선체는 흰 윗면과 잉크 밑면 두 색이고 그 사이에 주황 띠 하나가 지나간다. 돛은 두꺼운
 * 유리다(뒤가 비치되, 볼록한 면의 밝은 점과 가장자리의 그늘로 두께를 낸다). 전부 SVG
 * 의 채움과 흐림으로 그린다 - 그림 파일이 아니라서 어느 크기에서도 또렷하다.
 */
function ShipArt({ id }: { id: string }) {
  const { sails, hull } = S.SHIP_PATH;
  const [mainSail, jib] = sails.split(" M").map((p, i) => (i === 0 ? p : `M${p}`));
  const [hullOnly, cabin] = hull.split(" M").map((p, i) => (i === 0 ? p : `M${p}`));
  const ink = "#1b1712";
  return (
    <svg viewBox="0 0 96 96" aria-hidden>
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#fff5e6" />
          <stop offset="1" stopColor="#f1c58c" />
        </linearGradient>
        <linearGradient id={`${id}-keel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b342d" />
          <stop offset="1" stopColor="#0e0c0a" />
        </linearGradient>
        <linearGradient id={`${id}-mast`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#62584e" />
          <stop offset="0.45" stopColor="#17140f" />
          <stop offset="1" stopColor="#2f2923" />
        </linearGradient>
        <linearGradient id={`${id}-cabin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f6d9b0" />
        </linearGradient>
        <radialGradient id={`${id}-puff`} cx="0.32" cy="0.22" r="0.95">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="1" stopColor="#8a4200" stopOpacity="0.22" />
        </radialGradient>
        <filter id={`${id}-b1`} x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="1" />
        </filter>
        <filter id={`${id}-b2`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id={`${id}-hc`}>
          <path d={hullOnly} />
        </clipPath>
        <clipPath id={`${id}-sc`}>
          <path d={sails} />
        </clipPath>
      </defs>

      {/* 돛: 볼록한 면의 그늘, 밝은 점, 활대 쪽의 어둠 */}
      <g clipPath={`url(#${id}-sc)`}>
        <rect x="10" y="4" width="84" height="50" fill={`url(#${id}-puff)`} />
        <ellipse cx="39" cy="27" rx="5" ry="13" transform="rotate(30 39 27)" fill="#fff" fillOpacity="0.75" filter={`url(#${id}-b2)`} />
        <ellipse cx="61" cy="31" rx="3.4" ry="10" transform="rotate(-26 61 31)" fill="#fff" fillOpacity="0.65" filter={`url(#${id}-b2)`} />
        <path d="M14 51 H90" stroke="#7a3a00" strokeOpacity="0.3" strokeWidth="5" filter={`url(#${id}-b1)`} />
        <path d="M30 46 Q34 30 47 16" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
        <path d="M22 47 Q27 34 40 24" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="0.8" strokeLinecap="round" />
        <path d="M58 46 Q63 34 57 20" fill="none" stroke="#fff" strokeOpacity="0.38" strokeWidth="0.9" strokeLinecap="round" />
      </g>
      {/* 유리의 두께: 바깥은 밝은 테, 안쪽으로 옅은 그늘 */}
      <path d={mainSail} fill="none" stroke="#8a4200" strokeOpacity="0.16" strokeWidth="3.4" strokeLinejoin="round" clipPath={`url(#${id}-sc)`} />
      <path d={jib} fill="none" stroke="#8a4200" strokeOpacity="0.16" strokeWidth="3.4" strokeLinejoin="round" clipPath={`url(#${id}-sc)`} />
      <path d={mainSail} fill="none" stroke="#fff" strokeOpacity="0.96" strokeWidth="1.7" strokeLinejoin="round" />
      <path d={jib} fill="none" stroke="#fff" strokeOpacity="0.96" strokeWidth="1.7" strokeLinejoin="round" />

      {/* 돛대(둥근 기둥), 활대, 깃발 */}
      <rect x="49.3" y="4.4" width="3.4" height="51.4" rx="1.7" fill={`url(#${id}-mast)`} />
      <path d="M17 51.4 H88" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M19 50.6 H86" stroke="#fff" strokeOpacity="0.3" strokeWidth="0.7" strokeLinecap="round" />
      <path d="M50.8 3.2 Q44 4.6 37 7.8 Q44 9.6 50.8 12.2 Z" fill={ink} />
      <path d="M49.6 4.6 Q45 5.6 41 7.3" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.7" strokeLinecap="round" />

      {/* 선실: 앞면, 윗면, 오른쪽 그늘, 창 */}
      <path d={cabin} fill={`url(#${id}-cabin)`} />
      <path d="M26 44 H40 Q41.6 44 41.9 45.3 H24.1 Q24.4 44 26 44 Z" fill="#fff" />
      <path d="M38.6 45.3 H42 V54 H38.6 Z" fill="#8a4200" fillOpacity="0.16" />
      <rect x="28.6" y="46.6" width="7.4" height="4.8" rx="1.5" fill={ink} />
      <rect x="29.5" y="47.3" width="2.6" height="1.1" rx="0.55" fill="#fff" fillOpacity="0.75" />

      {/* 선체: 흰 윗면, 잉크 밑면, 그 사이의 주황 띠 */}
      <path d={hullOnly} fill={`url(#${id}-top)`} />
      <g clipPath={`url(#${id}-hc)`}>
        <path d="M0 62.4 Q30 66.8 48 66.8 Q70 66.8 96 57.4 V82 H0 Z" fill={`url(#${id}-keel)`} />
        <path d="M0 62 Q30 66.4 48 66.4 Q70 66.4 96 57" fill="none" stroke="#f7941e" strokeWidth="1.7" />
        <path d="M64 53 Q92 54 97 44 V82 H74 Q70 66 64 53 Z" fill="#7a3a00" fillOpacity="0.13" />
        <ellipse cx="29" cy="58.6" rx="15" ry="2.3" fill="#fff" filter={`url(#${id}-b1)`} />
        <ellipse cx="40" cy="71.5" rx="17" ry="1.7" fill="#fff" fillOpacity="0.22" filter={`url(#${id}-b1)`} />
      </g>
      {/* 뱃전: 밝은 테 한 줄과 그 아래의 그늘 */}
      <path d="M9 57 L84 56.6 Q89.5 56.2 92.6 53.4" fill="none" stroke="#b06a22" strokeOpacity="0.3" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M6.2 55.4 Q7 53.5 10 54 L82 54 Q89 53.6 93.7 50" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      {/* 둥근 창 셋: 테와 반짝임 */}
      {[
        [33.5, 60.9],
        [48, 61.6],
        [62.5, 60.5],
      ].map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="2.5" fill="#e3b176" />
          <circle cx={cx} cy={cy} r="1.8" fill={ink} />
          <circle cx={cx - 0.6} cy={cy - 0.6} r="0.55" fill="#fff" fillOpacity="0.8" />
        </g>
      ))}
    </svg>
  );
}
