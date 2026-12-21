/**
 * 지원 안내 화면의 발사 장면.
 *
 * 별, 지구, 로켓, 불꽃, 연기를 한 시계로 움직인다. React 상태로 매 프레임을
 * 다시 그리면 느리므로, 요소를 받아 직접 그리고 옮긴다. React 쪽에는
 * "안내를 열 때가 됐다"는 신호만 돌려준다.
 *
 * 로켓의 위치는 용수철과 가속도로 계산하고, 불꽃의 세기(추력)는 그 움직임에서
 * 나온다. 그래서 올라갈 때와 내려오다 멈출 때 불꽃이 알아서 커진다.
 */

export type SceneElements = {
  stage: HTMLElement;
  world: HTMLElement;
  earth: HTMLElement;
  atmosphere: HTMLElement;
  rocket: HTMLElement;
  stars: HTMLCanvasElement;
  fx: HTMLCanvasElement;
  /** 발사 때 함께 밀려나는 글 묶음. 없어도 된다. */
  copy: HTMLElement | null;
};

export type LaunchScene = {
  /** 발사한다. 로켓이 화면을 벗어날 즈음 onOpen 이 불린다. */
  trigger: () => void;
  /** 안내가 닫혔다. 로켓이 돌아온다. */
  close: () => void;
  /** 지원을 마쳤다. 로켓이 떠나고 돌아오지 않는다. */
  setLaunched: (launched: boolean) => void;
  /** 로켓이나 버튼에 커서가 올라갔다. 추력이 조금 오른다. */
  setHover: (hover: boolean) => void;
  destroy: () => void;
};

type Mode = "enter" | "idle" | "launch" | "away" | "return";
type Sprite = HTMLCanvasElement;
type Star = { x: number; y: number; z: number; a: number; ph: number; tw: number; warm: boolean };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };
type Puff = Spark & { r: number; hot: boolean };
type Cloud = Spark & { r: number; rot: number; spin: number; s: number };

/** 그림 안에서 로켓 노즐이 있는 자리 (가로, 세로 비율) */
const NOZZLE = { x: 0.488, y: 0.69 };
/** 로켓이 기울 때의 회전축. styles 의 transform-origin 과 같아야 한다. */
const PIVOT = { x: 0.5, y: 0.6 };
const ROCKET_RATIO = 692 / 1200;
/** 이 폭 이하에서는 글이 위, 로켓이 아래로 간다. styles 의 미디어 쿼리와 같아야 한다. */
const NARROW = 1000;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const noise = (t: number) =>
  (Math.sin(t * 31) + Math.sin(t * 17.3 + 1) + Math.sin(t * 53.7 + 2)) / 3;

/* ── 미리 그려 두는 빛 조각. 매 프레임 그라디언트를 만들지 않으려고 한 번만 그린다. ── */

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function glow(r: number, g: number, b: number): Sprite {
  const c = makeCanvas(128, 128);
  const x = c.getContext("2d");
  if (!x) return c;
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
  gr.addColorStop(0.35, `rgba(${r},${g},${b},.42)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr;
  x.fillRect(0, 0, 128, 128);
  return c;
}

/** 분사 기둥: 위가 밝고 아래로 가늘어지며 사라진다 */
function plume(r: number, g: number, b: number): Sprite {
  const w = 64;
  const h = 256;
  const c = makeCanvas(w, h);
  const x = c.getContext("2d");
  if (!x) return c;
  const im = x.createImageData(w, h);
  const d = im.data;
  for (let j = 0; j < h; j++) {
    const v = j / (h - 1);
    const width = (0.42 + 0.95 * v) * Math.pow(1 - v, 0.62) * 0.9 + 0.02;
    const inten = Math.pow(1 - v, 1.35) * Math.min(1, v / 0.03);
    for (let i = 0; i < w; i++) {
      const u = (i - (w - 1) / 2) / ((w - 1) / 2);
      const a = Math.exp((-(u * u) / (width * width)) * 2.6) * inten;
      const p = (j * w + i) * 4;
      d[p] = r;
      d[p + 1] = g;
      d[p + 2] = b;
      d[p + 3] = a * 255;
    }
  }
  x.putImageData(im, 0, 0);
  return c;
}

/** 연기 덩어리: 둥근 빛 하나가 아니라 여러 겹이 뭉친 모양 */
function cloud(r: number, g: number, b: number): Sprite {
  const c = makeCanvas(160, 160);
  const x = c.getContext("2d");
  if (!x) return c;
  for (let i = 0; i < 10; i++) {
    const ox = 80 + rnd(-30, 30);
    const oy = 80 + rnd(-28, 28);
    const rr = rnd(24, 46);
    const gr = x.createRadialGradient(ox, oy, 0, ox, oy, rr);
    gr.addColorStop(0, `rgba(${r},${g},${b},.5)`);
    gr.addColorStop(0.55, `rgba(${r},${g},${b},.2)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 160, 160);
  }
  return c;
}

export function createLaunchScene(
  el: SceneElements,
  opts: { onOpen: () => void },
): LaunchScene {
  const sx = el.stars.getContext("2d");
  const fx = el.fx.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SPR = {
    hot: glow(255, 240, 215),
    warm: glow(255, 150, 50),
    red: glow(255, 80, 20),
    smoke: glow(150, 150, 160),
    lit: glow(255, 190, 140),
    pOuter: plume(255, 84, 18),
    pMid: plume(255, 168, 48),
    pCore: plume(255, 246, 226),
  };
  const CLOUD = {
    gray: [0, 1, 2].map(() => cloud(176, 182, 198)),
    lit: [0, 1, 2].map(() => cloud(255, 176, 104)),
  };

  /* ── 배치: 로켓과 지구의 자리를 한곳에서 정한다 ── */
  const L = { vw: 1, vh: 1, visible: 0, rh: 0, rw: 0, cx: 0, rtop: 0, D: 0, k: 1 };
  let dpr = 1;
  let stars: Star[] = [];

  function layout() {
    const vw = el.stage.clientWidth || 1;
    const vh = el.stage.clientHeight || 1;
    const narrow = vw <= NARROW;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [el.stars, el.fx].forEach((c) => {
      c.width = Math.round(vw * dpr);
      c.height = Math.round(vh * dpr);
    });
    L.vw = vw;
    L.vh = vh;
    // 지평선이 화면 아래에서 올라온 높이
    L.visible = vh * (narrow ? 0.15 : 0.24);
    L.rh = vh * (narrow ? 0.38 : 0.62);
    if (narrow && el.copy) {
      // 좁고 낮은 화면에서는 로켓 머리가 버튼에 닿는다. 글 아래에 들어가는 만큼만 키운다.
      const copyBottom = el.copy.offsetTop + el.copy.offsetHeight;
      const room = (vh - L.visible - vh * 0.05 - copyBottom - 14) / 0.82;
      L.rh = Math.max(vh * 0.22, Math.min(L.rh, room));
    }
    L.rw = L.rh * ROCKET_RATIO;
    L.cx = vw * (narrow ? 0.5 : 0.68);
    // 로켓 날개 끝이 지평선보다 조금 위에 오도록
    L.rtop = vh - (L.visible - 0.18 * L.rh + vh * 0.05) - L.rh;
    // 지구는 화면보다 훨씬 큰 원이고 윗부분만 보인다
    L.D = narrow ? Math.max(vw * 2.6, vh * 1.3) : Math.max(vw * 1.9, vh * 1.6);
    // 불꽃과 입자의 크기 기준
    L.k = L.rw / 200;

    el.rocket.style.height = `${L.rh}px`;
    [el.earth, el.atmosphere].forEach((e) => {
      e.style.width = e.style.height = `${L.D}px`;
      e.style.left = `${L.cx - L.D / 2}px`;
    });

    const n = Math.min(340, Math.round((vw * vh) / 5200));
    stars = [];
    for (let i = 0; i < n; i++) {
      const z = Math.pow(Math.random(), 1.8) * 0.85 + 0.15;
      stars.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        z,
        a: rnd(0.35, 1) * (0.35 + z * 0.65),
        ph: Math.random() * 6.28,
        tw: rnd(0.4, 1.6),
        warm: Math.random() < 0.18,
      });
    }
  }

  /* ── 상태 ── */
  const S = {
    mode: (reduce ? "idle" : "enter") as Mode,
    t: 0,
    y: 0,
    vy: 0,
    ay: 0,
    tilt: 0,
    thr: 0,
    shake: 0,
    cam: 0,
    enter: reduce ? 1 : 0,
    hover: false,
    opened: false,
    gone: false,
    px: 0.5,
    py: 0.5,
    hasPointer: false,
    pendingSmoke: 0,
    groundAcc: 0,
    prevEtop: null as number | null,
  };
  let clock = 0;
  const sparks: Spark[] = [];
  const puffs: Puff[] = [];
  const smoke: Cloud[] = [];
  const ground: Cloud[] = [];

  const offscreenY = () => -(L.rtop + L.rh + 40);

  function open() {
    if (S.opened || S.gone) return;
    S.opened = true;
    opts.onOpen();
  }

  function liftOff() {
    S.mode = "launch";
    S.t = 0;
    S.shake = 1;
    S.pendingSmoke += 26;
  }

  function trigger() {
    if (S.opened || S.gone || S.mode === "launch" || S.mode === "away") return;
    // 모션을 줄이라고 설정한 사용자에게는 연출 없이 바로 연다
    if (reduce) {
      open();
      return;
    }
    liftOff();
  }

  function close() {
    if (!S.opened) return;
    S.opened = false;
    if (S.gone) return;
    if (S.mode === "away" || S.mode === "launch") {
      S.mode = "return";
      S.t = 0;
      S.y = offscreenY();
      S.vy = L.vh * 0.9;
    }
  }

  function setLaunched(launched: boolean) {
    if (launched === S.gone) return;
    S.gone = launched;
    if (launched) {
      if (reduce) {
        S.mode = "away";
        S.y = offscreenY();
        S.cam = 1;
      } else if (S.mode !== "launch" && S.mode !== "away") {
        liftOff();
      }
    } else if (S.mode === "away" || S.mode === "launch") {
      S.mode = "return";
      S.t = 0;
      S.y = offscreenY();
      S.vy = L.vh * 0.9;
    }
  }

  /* ── 입자 ── */
  function emit(nx: number, ny: number, dirx: number, diry: number, dt: number) {
    const k = L.k;
    const thr = S.thr;
    // 불티
    let n = thr * 70 * dt + Math.random();
    for (; n > 1; n--) {
      const sp = rnd(520, 1150) * k * (0.5 + thr);
      const side = rnd(-1, 1);
      sparks.push({
        x: nx + side * 14 * k,
        y: ny,
        vx: dirx * sp + side * 70 * k * -diry + rnd(-30, 30) * k,
        vy: diry * sp,
        life: 0,
        max: rnd(0.18, 0.5),
      });
    }
    // 불꽃 가장자리의 일렁임
    n = thr * 46 * dt + Math.random() * 0.8;
    for (; n > 1; n--) {
      const sp = rnd(300, 620) * k * (0.45 + thr);
      const side = rnd(-1, 1);
      puffs.push({
        x: nx + side * 13 * k,
        y: ny + 6 * k,
        vx: dirx * sp + side * 55 * k,
        vy: diry * sp,
        life: 0,
        max: rnd(0.22, 0.46),
        r: rnd(15, 28) * k,
        hot: Math.random() < 0.35,
      });
    }
    // 로켓을 따라 떨어지는 연기: 추력이 셀 때만
    const burst = Math.min(S.pendingSmoke, 4);
    S.pendingSmoke -= burst;
    let m = (thr > 0.72 ? (thr - 0.72) * 90 * dt : 0) + burst + Math.random() * 0.5;
    for (; m > 1; m--) {
      const side = rnd(-1, 1);
      smoke.push({
        x: nx + side * 22 * k,
        y: ny + rnd(60, 150) * k * (0.4 + thr),
        vx: side * rnd(40, 170) * k,
        vy: rnd(160, 420) * k,
        life: 0,
        max: rnd(1.1, 2.3),
        r: rnd(26, 50) * k,
        rot: 0,
        spin: 0,
        s: 0,
      });
    }
    if (smoke.length > 220) smoke.splice(0, smoke.length - 220);
  }

  /* ── 한 프레임 ── */
  function tick(dt: number) {
    if (!sx || !fx) return;
    clock += dt;
    S.t += dt;
    const { vw, vh, k } = L;

    // 1) 로켓의 움직임. 용수철 세기(kS)와 감쇠(cS)가 0 이면 가속도로 직접 민다.
    let target = 0;
    let kS = 60;
    let cS = 12.5;
    let base = 0.3;
    let cruise = 0;
    const float = reduce
      ? 0
      : Math.sin(clock * 1.25) * 7 * k + Math.sin(clock * 0.53) * 3 * k;

    if (S.mode === "enter") {
      // 화면 아래에서 솟아올라 자리를 잡는다
      S.enter = Math.min(1, S.enter + dt / 1.5);
      kS = 17;
      cS = 6.4;
      base = 0.34;
      target = float;
      if (S.t < 0.3) {
        S.vy = 0;
        kS = 0;
        cS = 0;
      }
      if (S.t > 2.6 && Math.abs(S.vy) < 8) S.mode = "idle";
    } else if (S.mode === "idle") {
      target = float + (S.hover ? -10 * k : 0);
    } else if (S.mode === "launch") {
      base = 1;
      if (S.t < 0.34) {
        // 바로 솟구치면 튕겨나간 것처럼 보인다. 잠깐 눌리며 힘을 모은다.
        target = 7 * k;
        kS = 220;
        cS = 24;
        S.shake = Math.max(S.shake, 0.9);
      } else {
        kS = 0;
        cS = 0;
        const p = Math.min(1, (S.t - 0.34) / 0.55);
        S.vy += -(700 + 8200 * p * p) * (vh / 800) * dt;
        S.cam += (1 - S.cam) * Math.min(1, dt * 2.4);
        if (S.y < -(L.rtop + L.rh + vh * 0.3)) S.mode = "away";
      }
      if (S.t > 0.98) open();
    } else if (S.mode === "away") {
      kS = 0;
      cS = 0;
      S.vy = 0;
      base = 0;
      cruise = 360;
      S.cam += (1 - S.cam) * Math.min(1, dt * 2.4);
      if (S.t > 0.98) open();
    } else if (S.mode === "return") {
      kS = 24;
      cS = 9.2;
      base = 0.36;
      target = float;
      S.cam += (0 - S.cam) * Math.min(1, dt * 2.6);
      if (S.t > 1.2 && Math.abs(S.y - target) < 2 && Math.abs(S.vy) < 10) {
        S.mode = "idle";
        S.cam = 0;
      }
    }
    if (S.mode === "enter" || S.mode === "idle") {
      S.cam += (0 - S.cam) * Math.min(1, dt * 3);
    }
    if (kS || cS) {
      S.ay = -kS * (S.y - target) - cS * S.vy;
      S.vy += S.ay * dt;
    } else {
      S.ay *= 0.9;
    }
    S.y += S.vy * dt;

    // 추력: 올라가는 속도와, 떨어지다 멈추려는 힘이 불꽃을 키운다
    let thrT =
      base +
      (S.hover && S.mode === "idle" ? 0.24 : 0) +
      clamp(-S.vy / (1500 * k), 0, 0.55) +
      clamp(-S.ay / (5200 * k), 0, 0.5);
    if (S.mode === "away") thrT = 0;
    if (reduce) thrT = 0.3;
    S.thr += (clamp(thrT, 0, 1.15) - S.thr) * Math.min(1, dt * (thrT > S.thr ? 12 : 5));

    // 기울기: 커서 쪽으로 살짝. 커서가 없는 기기에서는 천천히 흔들린다.
    let tiltT = 0;
    if (!reduce && (S.mode === "idle" || S.mode === "enter")) {
      tiltT = S.hasPointer
        ? clamp(((S.px * vw - L.cx) / vw) * 11, -4.5, 4.5)
        : Math.sin(clock * 0.7) * 1.1;
      tiltT += Math.sin(clock * 0.9 + 1) * 0.5;
    }
    S.tilt += (tiltT - S.tilt) * Math.min(1, dt * 3.2);

    // 흔들림
    S.shake = Math.max(0, S.shake - dt * 1.9);
    const sh = reduce ? 0 : S.shake * S.shake * 5.5;
    el.world.style.transform = sh
      ? `translate3d(${(Math.random() - 0.5) * sh}px,${(Math.random() - 0.5) * sh}px,0)`
      : "";

    // 2) 지구와 글의 자리. 카메라가 로켓을 따라 올라가면 세상은 아래로 내려간다.
    const ease = 1 - Math.pow(1 - S.enter, 3);
    const sink = (1 - ease) * L.visible * 1.25 + S.cam * (L.visible * 1.9);
    const etop = vh - L.visible + sink;
    el.earth.style.transform = el.atmosphere.style.transform = `translate3d(0,${etop}px,0)`;
    const rtop = L.rtop + S.y;
    el.rocket.style.transform = `translate3d(${L.cx - L.rw / 2}px,${rtop}px,0) rotate(${S.tilt}deg)`;
    if (el.copy) {
      // 지원을 마친 뒤의 감사 인사는 밀어내지 않는다
      const out = S.gone ? 0 : S.cam;
      el.copy.style.opacity = String(1 - out * 0.9);
      el.copy.style.setProperty("--launch-shift", `${out * 46}px`);
    }

    // 3) 별
    const moving = S.mode === "launch" || S.mode === "return" || S.mode === "enter";
    const camSpeed = 5 + cruise * S.cam + (moving ? -S.vy * 0.75 : 0);
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx.clearRect(0, 0, vw, vh);
    sx.lineCap = "round";
    const pxo = (S.px - 0.5) * -16;
    const pyo = (S.py - 0.5) * -10;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.y += camSpeed * s.z * dt;
      if (s.y > vh + 4) {
        s.y -= vh + 8;
        s.x = Math.random() * vw;
      } else if (s.y < -4) {
        s.y += vh + 8;
        s.x = Math.random() * vw;
      }
      const tw = reduce ? 1 : 0.72 + 0.28 * Math.sin(clock * s.tw + s.ph);
      const x = s.x + pxo * s.z;
      const y = s.y + pyo * s.z;
      const r = 0.5 + s.z * 0.95;
      // 빨리 지나가는 별은 점이 아니라 줄로 보인다
      const len = clamp(camSpeed * s.z * 0.034, -150, 150);
      const col = s.warm ? "255,226,196" : "214,228,255";
      if (Math.abs(len) > 2.5) {
        sx.strokeStyle = `rgba(${col},${s.a * tw * 0.8})`;
        sx.lineWidth = r * 1.3;
        sx.beginPath();
        sx.moveTo(x, y);
        sx.lineTo(x, y - len);
        sx.stroke();
      } else {
        sx.fillStyle = `rgba(${col},${s.a * tw})`;
        sx.beginPath();
        sx.arc(x, y, r, 0, 6.283);
        sx.fill();
      }
    }

    // 4) 불꽃. 노즐의 자리는 로켓의 위치와 기울기에서 계산한다.
    const rad = (S.tilt * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const ox = (NOZZLE.x - PIVOT.x) * L.rw;
    const oy = (NOZZLE.y - PIVOT.y) * L.rh;
    const nx = L.cx + ox * cos - oy * sin;
    const ny = rtop + PIVOT.y * L.rh + ox * sin + oy * cos;
    const dirx = -sin;
    const diry = cos;
    const R = L.D / 2;
    const dx = nx - L.cx;
    const horizon = etop + R - Math.sqrt(Math.max(0, R * R - dx * dx));
    const onScreen = ny > -L.rh && ny < vh + L.rh;
    if (!reduce && onScreen && S.thr > 0.03) emit(nx, ny, dirx, diry, dt);

    // 분사가 지표에 닿는 자리에서 연기가 양옆으로 깔린다
    const dEtop = etop - (S.prevEtop === null ? etop : S.prevEtop);
    S.prevEtop = etop;
    const gap = horizon - ny;
    const reachG = L.rw * (0.42 + 1.75 * S.thr) * 1.5;
    if (!reduce && onScreen && gap > -30) {
      const hit = S.thr * clamp(1.3 - gap / reachG, 0, 1);
      S.groundAcc += hit * (S.mode === "launch" ? 150 : 44) * dt;
      for (; S.groundAcc > 1; S.groundAcc--) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const sp = rnd(50, 250) * k * (0.45 + S.thr * 1.25);
        ground.push({
          x: nx + dirx * gap + side * rnd(0, 20) * k,
          y: horizon - rnd(-4, 12) * k,
          vx: side * sp,
          vy: -rnd(5, 34) * k * (0.5 + S.thr),
          life: 0,
          max: rnd(2.4, 5),
          r: rnd(15, 30) * k,
          rot: Math.random() * 6.28,
          spin: rnd(-0.35, 0.35),
          s: (Math.random() * 3) | 0,
        });
      }
      if (ground.length > 320) ground.splice(0, ground.length - 320);
    }

    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.clearRect(0, 0, vw, vh);
    const thr = S.thr;
    const fl = reduce ? 0 : noise(clock);
    const fl2 = reduce ? 0 : noise(clock * 1.7 + 4);

    // 연기는 빛보다 먼저, 덮어 그린다
    fx.globalCompositeOperation = "source-over";
    for (let i = smoke.length - 1; i >= 0; i--) {
      const p = smoke[i];
      p.life += dt;
      if (p.life > p.max) {
        smoke[i] = smoke[smoke.length - 1];
        smoke.pop();
        continue;
      }
      p.vx *= 1 - dt * 0.9;
      p.vy *= 1 - dt * 1.7;
      p.vy -= 22 * k * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt + camSpeed * 0.25 * dt;
      const u = p.life / p.max;
      const r = p.r * (1 + u * 3.2);
      const a = Math.sin(Math.min(1, u * 5) * 1.57) * (1 - u) * 0.2;
      // 갓 나온 연기는 불빛에 물들어 있다가 식으면서 회색이 된다
      fx.globalAlpha = a * (1 - Math.min(1, u * 2.2));
      fx.drawImage(SPR.lit, p.x - r, p.y - r, r * 2, r * 2);
      fx.globalAlpha = a * Math.min(1, u * 2.2 + 0.25);
      fx.drawImage(SPR.smoke, p.x - r, p.y - r, r * 2, r * 2);
    }
    for (let i = ground.length - 1; i >= 0; i--) {
      const p = ground[i];
      p.life += dt;
      if (p.life > p.max) {
        ground[i] = ground[ground.length - 1];
        ground.pop();
        continue;
      }
      p.vx *= 1 - dt * 0.8;
      p.vy *= 1 - dt * 0.45;
      // 지평선이 굽은 만큼 따라 내려가고, 지구가 내려가면 같이 내려간다
      const dxp = p.x - L.cx;
      const slope = dxp / Math.sqrt(Math.max(1, R * R - dxp * dxp));
      p.x += p.vx * dt;
      p.y += p.vy * dt + slope * p.vx * dt + dEtop;
      const u = p.life / p.max;
      const r = p.r * (1 + u * 2.7);
      const a = Math.min(1, u * 7) * Math.pow(1 - u, 1.4) * 0.3;
      const lit = clamp(thr * 1.5, 0, 1) * Math.exp(-Math.abs(p.x - nx) / (L.rw * 0.85));
      fx.save();
      fx.translate(p.x, p.y);
      fx.rotate(p.rot + p.spin * p.life);
      fx.globalAlpha = a;
      fx.drawImage(CLOUD.gray[p.s], -r, -r, r * 2, r * 2);
      if (lit > 0.03) {
        fx.globalAlpha = Math.min(1, a * lit * 1.5);
        fx.drawImage(CLOUD.lit[p.s], -r, -r, r * 2, r * 2);
      }
      fx.restore();
    }

    // 빛은 겹칠수록 밝아진다
    fx.globalCompositeOperation = "lighter";
    if (onScreen && thr > 0.02) {
      // 지평선에 비치는 엔진 빛
      const reach = clamp(1 - gap / (L.rh * 1.25), 0, 1);
      if (reach > 0 && gap > -40) {
        const gw = L.rw * (2.2 + thr * 3.2);
        const gh = L.rw * (0.5 + thr * 0.5);
        const ga = clamp(thr * reach * (0.5 + fl * 0.08), 0, 1);
        fx.globalAlpha = ga;
        fx.drawImage(SPR.warm, nx - gw / 2, horizon - gh * 0.32, gw, gh);
        fx.globalAlpha = ga * 0.6;
        fx.drawImage(SPR.hot, nx - gw * 0.22, horizon - gh * 0.16, gw * 0.44, gh * 0.4);
      }
      // 노즐 둘레의 빛
      const gr = L.rw * (0.5 + thr * 0.75);
      fx.globalAlpha = clamp(0.22 + thr * 0.3, 0, 0.7);
      fx.drawImage(SPR.warm, nx - gr, ny - gr * 0.72, gr * 2, gr * 2);

      // 분사 기둥: 바깥 주황, 가운데 노랑, 속심 흰색을 겹친다
      const len = L.rw * (0.42 + 1.75 * thr) * (1 + fl * 0.07);
      const nw = L.rw * 0.15;
      fx.save();
      fx.translate(nx, ny);
      fx.rotate(rad);
      fx.globalAlpha = 0.62;
      fx.drawImage(SPR.pOuter, -nw * 2.5, -nw * 0.3, nw * 5, len * 1.18);
      const mid = nw * 1.65 * (1 + fl2 * 0.06);
      fx.globalAlpha = 0.9;
      fx.drawImage(SPR.pMid, -mid, -nw * 0.2, mid * 2, len * 0.86);
      fx.globalAlpha = 1;
      fx.drawImage(SPR.pCore, -nw * 0.95, -nw * 0.1, nw * 1.9, len * (0.5 + fl2 * 0.04));
      // 충격파 마디: 추력이 셀수록 또렷하다
      if (thr > 0.42) {
        const step = len * 0.118;
        for (let i = 1; i <= 4; i++) {
          const w = nw * (1.25 - i * 0.2) * (1 + fl * 0.1);
          const h = step * 0.62;
          fx.globalAlpha = clamp((thr - 0.42) * 1.6, 0, 1) * (0.7 - i * 0.13);
          fx.drawImage(SPR.hot, -w, step * i - h / 2 + fl2 * 2, w * 2, h);
        }
      }
      fx.restore();
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life += dt;
      if (p.life > p.max) {
        puffs[i] = puffs[puffs.length - 1];
        puffs.pop();
        continue;
      }
      p.vx *= 1 - dt * 2.2;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const u = p.life / p.max;
      const r = p.r * (0.7 + u * 1.5);
      fx.globalAlpha = (1 - u) * (1 - u) * 0.34;
      fx.drawImage(p.hot && u < 0.4 ? SPR.warm : SPR.red, p.x - r, p.y - r, r * 2, r * 2);
    }
    fx.lineCap = "round";
    fx.lineWidth = Math.max(0.8, 1.5 * k);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life > p.max) {
        sparks[i] = sparks[sparks.length - 1];
        sparks.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const u = p.life / p.max;
      fx.globalAlpha = (1 - u) * 0.85;
      fx.strokeStyle = u < 0.35 ? "#ffe9c4" : "#ff9a3c";
      fx.beginPath();
      fx.moveTo(p.x, p.y);
      fx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
      fx.stroke();
    }
    fx.globalAlpha = 1;
  }

  /* ── 시작과 정리 ── */
  layout();
  if (!reduce) S.y = L.vh * 0.8;

  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    // 탭을 떠났다 돌아오면 그사이 시간이 한 번에 들어온다. 한 프레임 분량으로 자른다.
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    tick(dt);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    S.hasPointer = true;
    S.px = e.clientX / L.vw;
    S.py = e.clientY / L.vh;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("resize", layout);
  const observer =
    typeof ResizeObserver !== "undefined" ? new ResizeObserver(layout) : null;
  observer?.observe(el.stage);
  if (el.copy) observer?.observe(el.copy);

  return {
    trigger,
    close,
    setLaunched,
    setHover: (hover) => {
      S.hover = hover;
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", layout);
      observer?.disconnect();
    },
  };
}
