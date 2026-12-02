/**
 * 표지의 바다와 배: 물리.
 *
 * 화면과 무관한 계산만 있다(캔버스도 DOM 도 모른다). 그리는 쪽은
 * components/demoday/Sea.tsx 다. 나눈 이유: 숫자를 맞추는 일(얼마나 잠기는가,
 * 몇 초에 한 번 까딱이는가, 끌면 물이 얼마나 솟는가)을 브라우저 없이 돌려 볼 수
 * 있어야 한다.
 *
 * 좌표는 화면과 같다. x 는 오른쪽, y 는 아래쪽이 +, 각도는 시계 방향이 +.
 * 다만 수면의 높이 h 는 위쪽이 + 다(물이 솟으면 h 가 커진다). 길이는 px, 시간은 초.
 *
 * 세 가지가 서로를 민다.
 *   물    - 세로 기둥 여러 개. 이웃과 높이가 다르면 끌려가고(파동), 제자리로 돌아오려 하고,
 *           조금씩 잦아든다. 양 끝은 물결을 삼킨다(열린 바다라 되튀지 않는다).
 *   배    - 강체 하나(자리, 속도, 기울기). 선체를 세로 띠 일곱 개로 잘라 띠마다 잠긴 만큼
 *           위로 떠받는다. 한쪽이 더 잠기면 그쪽이 더 떠받혀 저절로 수면의 기울기를 따른다.
 *   둘 사이 - 선체가 물을 누르면 그 자리의 물이 내려가고 옆이 솟는다. 옆으로 가면 앞에
 *           물이 쌓이고 뒤가 꺼진다. 그래서 배를 끌면 물이 따라 움직인다.
 */

/* ─── 숫자 ───────────────────────────────────────────────────────────── */

/** 한 걸음의 길이. 화면이 느려도 물리는 늘 이 간격으로 나아간다. */
export const STEP = 1 / 120;

/** 물 */
const WAVE_SPEED = 250; // 물결이 번지는 빠르기(px/s)
const SPRING = 13; // 제자리로 돌아오려는 힘
const DAMP = 1.5; // 잦아드는 빠르기
const SMOOTH = 0.03; // 기둥 하나만 튀는 것을 눌러 준다
const SPONGE = 22; // 양 끝에서 물결을 삼키는 세기
const SPONGE_COLUMNS = 14;
const MAX_RISE = 30;

/** 배 */
const GRAVITY = 820;
const INERTIA = 430; // 질량 1 일 때의 회전 관성(px²)
/** 물속에서는 둘레의 물도 함께 움직여야 해서 더 무겁게 군다. */
const ADDED_MASS_Y = 1.25;
const ADDED_MASS_X = 0.3;
const ADDED_MASS_SPIN = 0.9;
const DRAG_Y = 5.2; // 물이 위아래 움직임을 붙잡는 세기
const DRAG_X = 1.25; // 앞뒤로는 덜 붙잡는다(배는 그쪽으로 가라고 생겼다)
const DRAG_SPIN_WATER = 2.3;
const DRAG_SPIN_AIR = 2.6;
const DRAG_AIR = 0.18;

/** 배가 물을 미는 세기 */
const PUSH_DOWN = 7.5;
const PUSH_BOW = 2.6;

/*
 * 바로 서려는 힘. 배 밑이 무거워서(바닥짐) 기울면 돌아온다. 물 위에서도, 손에 들려
 * 있을 때도 같다. 이것이 없으면 돛 끝을 잡고 옆으로 끌 때 선체가 물에 붙들려 뒤집힌다.
 */
const UPRIGHT = 15000;
/** 이보다 더 눕지는 않는다(rad). 넘으면 세게 밀어 올린다. */
const LEAN_LIMIT = 0.82;
const LEAN_STIFF = 420000;

/** 손으로 잡았을 때: 잡은 점과 손 사이의 용수철 */
const HOLD_SPRING = 380;
const HOLD_DAMP = 30;
const HOLD_MAX = 9000;
/** 잡은 점이 배를 돌리는 힘은 이만큼만 쓴다. 다 쓰면 손을 조금만 흔들어도 배가 돈다. */
const HOLD_TWIST = 0.18;

/** 놓으면 오늘 자리로 돌아간다 */
const CRUISE_GAIN = 1.5;
const CRUISE_MAX = 250;
const CRUISE_PULL = 2.4;

/* 선체. 무게중심이 원점이고, 띠마다 바닥(용골)의 깊이를 적는다. 가운데가 가장 깊다. */
const HULL_X = [-30, -20, -10, 0, 10, 20, 30];
const HULL_KEEL = [0.5, 4, 5.5, 6, 5.5, 4, 0.5];
const HULL_STRIP = 10;
/** 무게중심에서 갑판까지(위쪽). 띠가 이보다 더 잠기면 물이 갑판 위로 넘은 것이다. */
const HULL_DECK = 16;
/** 가만히 떠 있을 때 무게중심이 수면보다 얼마나 아래에 있는가. */
const REST_SINK = 3;
/** 뜨는 힘의 세기. 가만히 떠 있을 때 무게와 맞도록 잡는다. */
const BUOYANCY =
  GRAVITY / (HULL_STRIP * HULL_KEEL.reduce((sum, keel) => sum + keel + REST_SINK, 0));

/* ─── 모양 ───────────────────────────────────────────────────────────── */

export type SeaConfig = {
  /** 물이 놓이는 가로 폭. */
  width: number;
  /** 잔잔할 때 수면의 y. */
  level: number;
  /** 바닥의 y. 배는 이 아래로 내려가지 않는다. */
  floor: number;
  /** 배의 크기 배율(좁은 화면에서는 작다). 물리는 1 을 기준으로 하고 그릴 때 곱한다. */
  scale: number;
};

export type Ship = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 기울기(rad). 시계 방향이 +. */
  a: number;
  w: number;
  /** 선체가 물에 잠긴 정도. 0 이면 공중, 1 이면 갑판까지. */
  wet: number;
  /** 어느 쪽을 보는가. 1 이 오른쪽(데모데이 쪽). 돌 때는 -1 과 1 사이를 지난다. */
  flip: number;
};

export type Drop = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number };

export type Hold = {
  /** 손의 자리. */
  x: number;
  y: number;
  /** 배의 어디를 잡았는가(배 기준, 기울기 0 일 때의 좌표). */
  lx: number;
  ly: number;
};

export type Sea = {
  cfg: SeaConfig;
  dx: number;
  n: number;
  /** 수면의 높이(위가 +)와 그 속도. */
  h: Float32Array;
  v: Float32Array;
  sponge: Float32Array;
  t: number;
  ship: Ship;
  /** 오늘 자리. 놓으면 여기로 돌아간다. */
  home: number;
  hold: Hold | null;
  drops: Drop[];
  /** 방금 물에 떨어진 세기(0~1). 그리는 쪽이 쓰고 0 으로 되돌린다. */
  splash: number;
};

export function createSea(cfg: SeaConfig, home: number, startX = home): Sea {
  const dx = cfg.width < 520 ? 6 : 8;
  const n = Math.max(8, Math.ceil(cfg.width / dx) + 1);
  const sponge = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const edge = Math.min(i, n - 1 - i);
    const k = edge >= SPONGE_COLUMNS ? 0 : 1 - edge / SPONGE_COLUMNS;
    sponge[i] = SPONGE * k * k;
  }
  return {
    cfg,
    dx,
    n,
    h: new Float32Array(n),
    v: new Float32Array(n),
    sponge,
    t: 0,
    ship: { x: startX, y: cfg.level + REST_SINK, vx: 0, vy: 0, a: 0, w: 0, wet: 0.5, flip: 1 },
    home,
    hold: null,
    drops: [],
    splash: 0,
  };
}

/* ─── 수면 읽기 ──────────────────────────────────────────────────────── */

/*
 * 너울. 계산하지 않고 얹는 잔잔한 물결이다. 아무도 건드리지 않아도 바다는 가만히 있지
 * 않는다. 파장과 주기가 다른 둘을 더해 같은 모양이 되풀이되어 보이지 않게 한다.
 */
const SWELLS = [
  { amp: 2.1, length: 270, period: 3.5, dir: 1, phase: 0 },
  { amp: 1.15, length: 150, period: 2.4, dir: -1, phase: 1.7 },
];

function swell(x: number, t: number) {
  let up = 0;
  for (const s of SWELLS) {
    up += s.amp * Math.sin((2 * Math.PI * x) / s.length - s.dir * ((2 * Math.PI * t) / s.period) + s.phase);
  }
  return up;
}

function swellSpeed(x: number, t: number) {
  let up = 0;
  for (const s of SWELLS) {
    const omega = (2 * Math.PI) / s.period;
    up +=
      -s.dir *
      omega *
      s.amp *
      Math.cos((2 * Math.PI * x) / s.length - s.dir * omega * t + s.phase);
  }
  return up;
}

function sample(arr: Float32Array, sea: Sea, x: number) {
  const f = Math.min(Math.max(x / sea.dx, 0), sea.n - 1);
  const i = Math.min(Math.floor(f), sea.n - 2);
  const k = f - i;
  return arr[i] * (1 - k) + arr[i + 1] * k;
}

/** 그 자리 수면의 y(아래가 +). */
export function surfaceY(sea: Sea, x: number) {
  return sea.cfg.level - sample(sea.h, sea, x) - swell(x, sea.t);
}

/** 그 자리 수면이 위아래로 움직이는 속도(아래가 +). */
function surfaceVy(sea: Sea, x: number) {
  return -(sample(sea.v, sea, x) + swellSpeed(x, sea.t));
}

/** 수면의 기울기. 오른쪽으로 갈수록 내려가면 +. */
export function surfaceSlope(sea: Sea, x: number) {
  const d = sea.dx;
  return (surfaceY(sea, x + d) - surfaceY(sea, x - d)) / (2 * d);
}

const column = (sea: Sea, x: number) => Math.min(Math.max(Math.round(x / sea.dx), 1), sea.n - 2);

/* ─── 밖에서 건드리기 ────────────────────────────────────────────────── */

/**
 * 물을 휘젓는다(마우스가 물을 지나갈 때). 지나간 자리는 꺼지고 가는 쪽 앞이 솟는다.
 * speed 는 가로 속도(px/s).
 */
export function stir(sea: Sea, x: number, speed: number) {
  const strength = Math.min(Math.abs(speed), 1600) * 0.02;
  if (strength < 0.4) return;
  const at = column(sea, x);
  const ahead = speed > 0 ? 1 : -1;
  for (let k = -2; k <= 2; k += 1) {
    const i = at + k;
    if (i > 0 && i < sea.n - 1) sea.v[i] -= strength * (1 - Math.abs(k) / 3);
  }
  for (let k = 3; k <= 6; k += 1) {
    const i = at + ahead * k;
    if (i > 0 && i < sea.n - 1) sea.v[i] += strength * 0.8 * (1 - (k - 3) / 4);
  }
}

/** 물 한 곳에 무언가 떨어졌다. 가운데가 꺼지고 둘레가 솟는다. */
function plunge(sea: Sea, x: number, halfWidth: number, power: number) {
  const at = column(sea, x);
  const reach = Math.max(1, Math.round(halfWidth / sea.dx));
  for (let k = -reach - 3; k <= reach + 3; k += 1) {
    const i = at + k;
    if (i <= 0 || i >= sea.n - 1) continue;
    if (Math.abs(k) <= reach) sea.v[i] -= power * (1 - (0.5 * Math.abs(k)) / reach);
    else sea.v[i] += power * 0.75 * (1 - (Math.abs(k) - reach - 1) / 3);
  }
}

/* ─── 한 걸음 ────────────────────────────────────────────────────────── */

function stepWater(sea: Sea, dt: number) {
  const { h, v, sponge, n, dx } = sea;
  const c = (WAVE_SPEED * WAVE_SPEED) / (dx * dx);
  // 속도를 먼저, 높이를 나중에(순서를 지키면 오래 돌려도 에너지가 불어나지 않는다).
  for (let i = 1; i < n - 1; i += 1) {
    const pull = c * (h[i - 1] - 2 * h[i] + h[i + 1]);
    v[i] += (pull - SPRING * h[i] - (DAMP + sponge[i]) * v[i]) * dt;
  }
  let left = v[0];
  for (let i = 1; i < n - 1; i += 1) {
    const here = v[i];
    v[i] += SMOOTH * (left - 2 * here + v[i + 1]);
    left = here;
  }
  for (let i = 1; i < n - 1; i += 1) {
    h[i] += v[i] * dt;
    // 아무리 휘저어도 물이 표지 밖으로 솟지는 않는다. 한계에 닿으면 속도도 꺾는다.
    if (h[i] > MAX_RISE) {
      h[i] = MAX_RISE;
      if (v[i] > 0) v[i] *= 0.4;
    } else if (h[i] < -MAX_RISE) {
      h[i] = -MAX_RISE;
      if (v[i] < 0) v[i] *= 0.4;
    }
  }
  h[0] = 0;
  h[n - 1] = 0;
  v[0] = 0;
  v[n - 1] = 0;
}

function stepShip(sea: Sea, dt: number) {
  const s = sea.ship;
  const { cfg } = sea;
  const cos = Math.cos(s.a);
  const sin = Math.sin(s.a);

  let fx = 0;
  let fy = GRAVITY;
  let torque = 0;
  let wetSum = 0;
  let pushed = 0;

  for (let i = 0; i < HULL_X.length; i += 1) {
    const lx = HULL_X[i];
    const keel = HULL_KEEL[i];
    // 용골의 자리(세계 좌표)
    const rx = lx * cos - keel * sin;
    const ry = lx * sin + keel * cos;
    const px = s.x + rx;
    const py = s.y + ry;
    const top = surfaceY(sea, px);
    const depth = Math.min(Math.max(py - top, 0), keel + HULL_DECK);
    if (depth <= 0) continue;

    const wet = depth / (keel + HULL_DECK);
    wetSum += wet;

    // 뜨는 힘은 잠긴 부분의 한가운데에 건다.
    const cy = ry - depth / 2;
    const lift = -BUOYANCY * HULL_STRIP * depth;
    fy += lift;
    torque += rx * lift;

    // 물이 붙잡는 힘. 그 점이 물에 대해 움직이는 속도에 맞선다.
    const vpx = s.vx - s.w * cy;
    const vpy = s.vy + s.w * rx;
    const relY = vpy - surfaceVy(sea, px);
    const share = wet / HULL_X.length;
    const dragX = -DRAG_X * share * vpx * (1 + Math.abs(vpx) * 0.0016);
    const dragY = -DRAG_Y * share * relY * (1 + Math.abs(relY) * 0.0022);
    fx += dragX;
    fy += dragY;
    torque += rx * dragY - cy * dragX;

    // 선체가 누르면 그 자리의 물이 내려간다.
    const j = column(sea, px);
    const push = PUSH_DOWN * wet * relY * dt;
    sea.v[j] -= push;
    pushed += push;
  }

  const wetAvg = wetSum / HULL_X.length;

  // 눌려 내려간 만큼은 선체 양 끝 바깥에서 솟는다(물은 줄지 않는다).
  if (pushed !== 0) {
    const half = HULL_X[HULL_X.length - 1] + HULL_STRIP;
    for (const side of [-1, 1]) {
      const at = column(sea, s.x + side * half);
      for (let k = 0; k < 3; k += 1) {
        const i = at + side * k;
        if (i > 0 && i < sea.n - 1) sea.v[i] += pushed / 6;
      }
    }
  }

  // 옆으로 가면 앞에 물이 쌓이고 뒤가 꺼진다.
  if (wetAvg > 0.08 && Math.abs(s.vx) > 6) {
    const ahead = s.vx > 0 ? 1 : -1;
    const speed = Math.min(Math.abs(s.vx), 900);
    // 빠를수록 훨씬 크게 솟는다(천천히 갈 때는 잔물결, 끌어당길 때는 물이 밀려 올라온다).
    const amount = PUSH_BOW * speed * (0.25 + speed / 320) * wetAvg * dt;
    const bow = column(sea, s.x + ahead * 36);
    const stern = column(sea, s.x - ahead * 38);
    for (let k = 0; k < 4; k += 1) {
      const f = bow + ahead * k;
      const b = stern - ahead * k;
      if (f > 0 && f < sea.n - 1) sea.v[f] += amount * (1 - k / 4);
      if (b > 0 && b < sea.n - 1) sea.v[b] -= amount * 0.6 * (1 - k / 4);
    }
  }

  // 공기도 조금은 붙잡는다.
  fx -= DRAG_AIR * s.vx;
  fy -= DRAG_AIR * s.vy;

  if (sea.hold) {
    // 잡은 점을 손 쪽으로 당긴다. 무게중심이 아닌 곳을 잡으면 배가 매달려 흔들린다.
    const hx = sea.hold.lx * cos - sea.hold.ly * sin;
    const hy = sea.hold.lx * sin + sea.hold.ly * cos;
    const vhx = s.vx - s.w * hy;
    const vhy = s.vy + s.w * hx;
    let px = HOLD_SPRING * (sea.hold.x - (s.x + hx)) - HOLD_DAMP * vhx;
    let py = HOLD_SPRING * (sea.hold.y - (s.y + hy)) - HOLD_DAMP * vhy;
    const size = Math.hypot(px, py);
    if (size > HOLD_MAX) {
      px *= HOLD_MAX / size;
      py *= HOLD_MAX / size;
    }
    fx += px;
    fy += py;
    torque += HOLD_TWIST * (hx * py - hy * px);
  } else if (wetAvg > 0.12) {
    // 놓여 있으면 오늘 자리로 간다. 멀수록 빨리, 다가오면 천천히.
    const away = sea.home - s.x;
    const want = Math.max(-CRUISE_MAX, Math.min(CRUISE_MAX, CRUISE_GAIN * away));
    fx += CRUISE_PULL * (want - s.vx) * Math.min(1, wetAvg * 2.2);
  }

  // 바닥짐이 일으켜 세운다. 한계를 넘게 누우면 더 세게(뒤집힌 배는 이 선체로는 못 돌아온다).
  torque -= UPRIGHT * Math.sin(s.a);
  const lean = Math.abs(s.a) - LEAN_LIMIT;
  if (lean > 0) {
    torque -= Math.sign(s.a) * lean * LEAN_STIFF;
    // 한계 밖으로 더 나가려는 회전은 바로 죽인다.
    if (s.w * s.a > 0) torque -= 14 * INERTIA * s.w;
  }
  torque -= (wetAvg > 0.05 ? DRAG_SPIN_WATER : DRAG_SPIN_AIR) * INERTIA * s.w;

  const massX = 1 + ADDED_MASS_X * wetAvg;
  const massY = 1 + ADDED_MASS_Y * wetAvg;
  const spin = INERTIA * (1 + ADDED_MASS_SPIN * wetAvg);

  const wasDry = s.wet < 0.04;
  const fallSpeed = s.vy;

  s.vx += (fx / massX) * dt;
  s.vy += (fy / massY) * dt;
  s.w += (torque / spin) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.a += s.w * dt;
  s.wet = wetAvg;

  // 공중에 있다가 물에 닿았다.
  if (wasDry && wetAvg >= 0.04 && fallSpeed > 120) {
    const power = Math.min(1, (fallSpeed - 120) / 760);
    plunge(sea, s.x, 34, 90 + 250 * power);
    spray(sea, s.x, surfaceY(sea, s.x), power);
    sea.splash = Math.max(sea.splash, power);
  }

  // 화면 밖으로 나가지 않는다.
  const margin = 26;
  if (s.x < margin) {
    s.x = margin;
    if (s.vx < 0) s.vx *= -0.25;
  } else if (s.x > cfg.width - margin) {
    s.x = cfg.width - margin;
    if (s.vx > 0) s.vx *= -0.25;
  }
  const bottom = cfg.floor - 8;
  if (s.y > bottom) {
    s.y = bottom;
    if (s.vy > 0) s.vy *= -0.2;
  }

  /*
   * 가는 쪽을 본다. 놓여서 왼쪽으로 돌아갈 때는 돌아서서 가고, 도착하면 다시 데모데이 쪽을
   * 본다. 잡혀 있는 동안에는 돌지 않는다(손 안에서 뒤집히면 어지럽다).
   */
  const away = sea.home - s.x;
  const face = !sea.hold && away < -28 ? -1 : 1;
  s.flip += (face - s.flip) * Math.min(1, 7 * dt);
}

function spray(sea: Sea, x: number, y: number, power: number) {
  const count = Math.round(8 + 22 * power);
  for (let i = 0; i < count; i += 1) {
    // 가운데에서 바깥으로, 가장자리일수록 낮고 멀리.
    const side = i % 2 === 0 ? 1 : -1;
    const spread = 0.25 + 0.75 * rand(sea);
    sea.drops.push({
      x: x + side * (10 + 30 * spread * rand(sea)),
      y: y - 2,
      vx: side * (40 + 190 * spread) * (0.6 + 0.6 * power),
      vy: -(150 + 330 * (1 - 0.55 * spread) * (0.5 + 0.7 * power)) * (0.7 + 0.5 * rand(sea)),
      r: 1.1 + 2.1 * rand(sea) * (0.6 + 0.4 * power),
      age: 0,
      life: 0.7 + 0.6 * rand(sea),
    });
  }
  if (sea.drops.length > 140) sea.drops.splice(0, sea.drops.length - 140);
}

/*
 * 물방울이 흩어지는 모양을 정하는 난수. Math.random 을 쓰지 않는다 - 같은 입력에 같은
 * 결과가 나와야 숫자를 맞출 때 비교할 수 있다.
 */
let seed = 0x2f6e2b1;
function rand(_sea: Sea) {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return ((seed >>> 0) % 10000) / 10000;
}

function stepDrops(sea: Sea, dt: number) {
  const list = sea.drops;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const d = list[i];
    d.age += dt;
    d.vy += GRAVITY * 0.95 * dt;
    d.vx *= 1 - 0.6 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    const gone = d.age > d.life || d.x < 0 || d.x > sea.cfg.width;
    // 다시 물에 떨어지면 작은 물결 하나를 남기고 사라진다.
    if (!gone && d.vy > 0 && d.y >= surfaceY(sea, d.x)) {
      const j = column(sea, d.x);
      sea.v[j] -= 5 * d.r;
      list.splice(i, 1);
    } else if (gone) {
      list.splice(i, 1);
    }
  }
}

/** 한 걸음(STEP 초) 나아간다. */
export function step(sea: Sea) {
  stepWater(sea, STEP);
  stepShip(sea, STEP);
  stepDrops(sea, STEP);
  sea.t += STEP;
}

/** 배가 가만히 떠 있을 때 무게중심의 y. 처음 놓을 자리를 정할 때 쓴다. */
export const restY = (cfg: SeaConfig) => cfg.level + REST_SINK;

/** 그리는 쪽이 선체의 모양을 맞출 때 쓰는 치수(무게중심 기준). */
export const HULL = { half: 40, keel: 6, deck: HULL_DECK } as const;
