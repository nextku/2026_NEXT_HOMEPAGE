import styled, { css, keyframes } from "styled-components";

import { EASE, NARROW, WIDE, poster, posterLatin, squircle } from "./base";
import { DUR, press, rowHover, stagger } from "./motion";

/* ─── 표지 (색면) ─────────────────────────────────────────────────────── */

/*
 * 무대. 색면들이 같은 바깥 선에 맞춰 놓이고 사이는 12px 이다.
 * 색면 사이가 좁아야 서로 한 장의 포스터처럼 읽힌다.
 */
export const Stage = styled.div`
  display: grid;
  gap: 12px;
  padding: 4px 12px 0;

  ${WIDE} {
    padding: 12px 24px 0;
  }
`;

export const CoverWrap = styled.section``;

/*
 * 표지는 Figma 시안(1920 × 1080, "01 표지")을 그대로 옮긴 것이다. 시안의 1px 을 --u 로 두고
 * 그림 · 큰 글자 · 오른쪽 글줄의 자리와 크기를 전부 --u 의 배수로 적는다. 그래야 폭이
 * 바뀌어도 로켓이 SH 와 P 사이(I 의 자리)에 정확히 선다.
 *
 * 시안의 맨 위 148px(로고와 사실 줄)은 여기서는 떠 있는 내비게이션 아래의 사실 줄이
 * 대신한다. 그래서 그림판(Art)의 기준점은 시안의 y=148(가는 줄)이다.
 */
const COVER = {
  /** 시안의 폭, 그리고 가는 줄 아래로 남는 높이. */
  width: 1920,
  height: 932,
  /** 좁은 화면은 시안의 왼쪽(SHIP 과 로켓)만 잘라 보여준다. 시안의 x=40 부터 1250 만큼. */
  narrowFrom: 40,
  narrowWidth: 1250,
} as const;

/** 시안의 치수를 지금 폭의 길이로. */
const u = (n: number) => `calc(${n} * var(--u))`;
/** 시안의 x 좌표를 그림판 안의 자리로. */
const x = (n: number) => `calc((${n} - var(--ox)) * var(--u))`;

export const Field = styled.div`
  position: relative;
  /* 안의 층(사진, 글자, 로켓)이 이 안에서만 앞뒤를 다투게 한다. */
  z-index: 0;
  overflow: hidden;
  /* 표지는 화면 모드와 상관없이 늘 밤하늘이다. */
  background: #0a0a0a;
  color: #ffffff;
  ${squircle(30)}

  ${WIDE} {
    ${squircle(40)}
  }
`;

/*
 * 시안의 폭(1920)까지만 커진다. 그보다 넓은 화면에서는 가운데에 서고, 양옆은 사진이 채운다
 * (사진은 시안보다 좌우로 훨씬 넓다).
 */
export const Canvas = styled.div`
  position: relative;
  container-type: inline-size;
  max-width: ${COVER.width}px;
  margin: 0 auto;
  --u: calc(100cqw / ${COVER.narrowWidth});
  --ox: ${COVER.narrowFrom};
  --pad: 22px;
  padding-top: 22px;

  ${WIDE} {
    --u: calc(100cqw / ${COVER.width});
    --ox: 0;
    --pad: max(${u(96)}, 28px);
    /* 위쪽 96px 은 떠 있는 내비게이션이 지나가는 자리다. */
    padding-top: 96px;
  }
`;

/* 위쪽을 어둡게 눌러 사실 줄과 내비게이션이 별 위에서도 읽히게 한다. */
export const TopShade = styled.div`
  position: absolute;
  z-index: -1;
  top: 0;
  left: -100vw;
  right: -100vw;
  height: max(${u(240)}, 200px);
  background: linear-gradient(to bottom, rgba(10, 10, 10, 0.8), rgba(10, 10, 10, 0));
  pointer-events: none;
`;

export const Facts = styled.dl`
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
  margin: 0 var(--pad);
  padding-bottom: 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.28);
  font-family: var(--f-cover-ko);
  font-weight: 500;
  font-size: 14.5px;
  line-height: 1.4;

  dt {
    font-size: 12.5px;
    color: #b5b5b5;
    margin-bottom: 3px;
  }
  /* 상금 칸의 값. 표지는 모드와 상관없이 어두워서 색을 그대로 적는다(출항 글자와 같은 주황). */
  > div[data-prize] dd {
    color: #f7941e;
    font-weight: 700;
  }

  ${NARROW} {
    /* 행사 이름은 위 한 줄이 이미 말한다. */
    > div:first-child {
      display: none;
    }
    /* 기간은 길어서 한 줄을 다 쓴다. */
    > div:nth-child(2) {
      grid-column: 1 / -1;
    }
  }

  ${WIDE} {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 14px 28px;
    padding-bottom: max(${u(26)}, 18px);
    font-size: clamp(14px, ${u(22)}, 22px);

    dt {
      font-size: clamp(12.5px, ${u(18)}, 18px);
      margin-bottom: max(${u(4)}, 2px);
    }
  }
`;

/* 가는 줄 아래. 넓은 화면에서 오른쪽 글줄이 그림판과 같은 기준점에서 자리를 잡게 묶는다. */
export const Scene = styled.div`
  position: relative;
`;

/* 가는 줄 아래의 그림판. 사진 · 큰 글자 · 로켓이 시안의 자리 그대로 놓인다. */
export const Art = styled.div`
  position: relative;
  aspect-ratio: ${COVER.narrowWidth} / ${COVER.height};

  ${WIDE} {
    aspect-ratio: ${COVER.width} / ${COVER.height};
  }
`;

const photo = css`
  position: absolute;
  top: ${u(-790 - 148)};
  width: ${u(4581)};
  height: ${u(1909)};
  max-width: none;
  pointer-events: none;
  user-select: none;
`;

/* 발사 사진(전면). 맨 뒤에 깔린다. */
export const Launch = styled.img`
  ${photo}
  z-index: -1;
  left: ${x(-1448)};
  /* 좁은 화면에서는 사진의 위쪽 끝이 글줄 뒤에 걸린다. 끝을 풀어 선이 보이지 않게 한다. */
  mask-image: linear-gradient(to bottom, transparent, #000 12%);
`;

/* 연기(컷아웃). 전면 사진과 같은 치수로 같은 자리에 겹치고, 큰 글자와 로켓 앞에 선다. */
export const Smoke = styled.img`
  ${photo}
  z-index: 2;
  left: ${x(-1449)};
  filter: drop-shadow(${u(-14)} ${u(10)} ${u(48)} rgba(0, 0, 0, 0.55));
`;

/*
 * 마우스를 올린 것만 위로 올라간다(대표: "올린 글자만 위로 올라가게"). S · H · P 와 로켓(I)이
 * 각각 따로다. 떠나면 제자리로 내려온다.
 *
 * 올라가는 것은 안쪽 조각이고, 마우스를 받는 바깥 자리는 움직이지 않는다. 받는 자리가 함께
 * 올라가면 아래쪽에 올린 마우스가 곧 벗어나서 오르내리기를 되풀이한다.
 */
const LIFT = 34;
const lift = css`
  transition: transform 520ms ${EASE};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/*
 * 로켓. 사진에서 따로 오려 낸 조각이라 혼자 움직인다(전면 사진에서는 로켓을 지웠다).
 * 아래 끝(분사 불기둥)은 풀어 두어서, 올라가도 연기와 이어진 자리가 보이지 않는다.
 */
export const Rocket = styled.div`
  position: absolute;
  z-index: 1;
  top: ${u(242.14 - 148)};
  left: ${x(664.76)};
  width: ${u(325.19)};
  height: ${u(622.11)};
  pointer-events: none;
`;

/* 로켓이 마우스를 받는 자리. 조각의 네모는 양옆 글자를 덮으므로 가운데만 받는다. */
export const RocketHit = styled.div`
  position: absolute;
  inset: 0 20% 8%;
  pointer-events: auto;
`;

export const RocketBody = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  user-select: none;
  filter: drop-shadow(${u(-14)} ${u(10)} ${u(48)} rgba(0, 0, 0, 0.55));
  ${lift}

  @media (hover: hover) {
    ${RocketHit}:hover ~ & {
      transform: translateY(${u(-LIFT)});
    }
  }
`;

const rise = keyframes`
  from { transform: translateY(6%); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
`;

/* SH 와 P 가 놓이는 자리. I 는 로켓이다. */
export const Letters = styled.span<{ $at: number }>`
  position: absolute;
  top: ${u(234.9 - 148)};
  left: ${(p) => x(p.$at)};
  font-family: var(--f-cover-latin);
  font-weight: 900;
  font-size: ${u(690)};
  line-height: 0.84;
  letter-spacing: 0;
  white-space: nowrap;
  user-select: none;
`;

/* 글자 하나가 마우스를 받는 자리. */
export const Letter = styled.span`
  display: inline-block;
`;

/* 글자의 모양. 들어올 때 하나씩 올라오고, 마우스를 올리면 그 글자만 올라간다. */
export const Glyph = styled.span<{ $i: number; $play: boolean }>`
  display: inline-block;
  color: transparent;
  background-image:
    linear-gradient(180deg, rgba(247, 148, 31, 0) 50%, rgba(247, 148, 31, 0.6) 100%),
    linear-gradient(#ffffff, #ffffff);
  -webkit-background-clip: text;
  background-clip: text;
  ${lift}
  ${(p) =>
    p.$play &&
    css`
      animation: ${rise} 800ms ${EASE} ${p.$i * 100}ms backwards;
    `}

  @media (hover: hover) {
    ${Letter}:hover > & {
      transform: translateY(${u(-LIFT)});
    }
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const wordsRise = keyframes`
  from { transform: translateY(18%); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
`;

/* 출항 · 한 줄 소개 · 날짜. 넓은 화면에서는 그림판 오른쪽에, 좁은 화면에서는 그림판 위에 놓인다. */
export const Words = styled.div<{ $play: boolean }>`
  position: relative;
  z-index: 5;
  padding: 26px var(--pad) 6px;
  font-family: var(--f-cover-ko);
  font-weight: 500;

  ${WIDE} {
    position: absolute;
    top: ${u(222 - 148)};
    left: ${x(1277)};
    padding: 0;
  }

  > * {
    ${(p) =>
      p.$play &&
      css`
        animation: ${wordsRise} 700ms ${EASE} backwards;
      `}
  }
  > *:nth-child(2) {
    animation-delay: 70ms;
  }
  > *:nth-child(3) {
    animation-delay: 140ms;
  }
  > *:nth-child(4) {
    animation-delay: 200ms;
  }

  @media (prefers-reduced-motion: reduce) {
    > * {
      animation: none;
    }
  }
`;

export const Ko = styled.h1`
  font-weight: 700;
  font-size: 40px;
  line-height: 1.3;
  color: #f7941e;

  ${WIDE} {
    font-size: ${u(68)};
    line-height: ${106 / 68};
  }
`;

export const Tagline = styled.p`
  margin-top: 6px;
  font-size: 17px;
  line-height: 1.5;
  white-space: pre-line;

  ${WIDE} {
    margin-top: 0;
    font-size: max(${u(30)}, 15px);
  }
`;

export const EventDate = styled.p`
  margin-top: 22px;
  font-family: var(--f-cover-latin);
  font-weight: 900;
  font-size: 58px;
  line-height: 0.9;
  letter-spacing: 0;
  white-space: nowrap;

  ${WIDE} {
    margin: ${u(56)} 0 0 ${u(-4)};
    font-size: ${u(112)};
  }
`;

export const EventTime = styled.p`
  margin-top: 8px;
  font-size: 15px;
  color: #d0d0d0;
  white-space: nowrap;

  ${WIDE} {
    margin-top: ${u(6)};
    font-size: max(${u(26)}, 13.5px);
  }
`;

/* ── 눈금자 ──────────────────────────────────────────────────────────── */

/** 눈금자가 차지하는 높이. 바늘과 날짜 글자가 이 값에 맞춰 선다. */
const RULER = { narrow: 84, wide: 124 } as const;

/* 눈금자 뒤를 어둡게 눌러, 밝은 연기 위에서도 눈금과 날짜가 읽히게 한다. */
export const BottomShade = styled.div`
  position: absolute;
  z-index: 3;
  left: -100vw;
  right: -100vw;
  bottom: 0;
  height: ${RULER.narrow + 70}px;
  background: linear-gradient(
    to top,
    rgba(6, 8, 14, 0.88),
    rgba(6, 8, 14, 0.6) 45%,
    rgba(6, 8, 14, 0)
  );
  pointer-events: none;

  ${WIDE} {
    height: ${RULER.wide + 110}px;
  }
`;

const stand = keyframes`
  from { transform: scaleY(0); }
  to   { transform: scaleY(1); }
`;

/*
 * 준비 기간의 하루가 눈금 하나다. 장식이 아니라 일정표다 - 마감일은 긴 눈금과 날짜,
 * 오늘은 굵은 눈금, 지나온 날은 진하고 남은 날은 옅다.
 */
export const Ruler = styled.div`
  position: absolute;
  z-index: 4;
  left: var(--pad);
  right: var(--pad);
  bottom: 0;
  height: ${RULER.narrow}px;
  font-family: var(--f-ui);

  ${WIDE} {
    height: ${RULER.wide}px;
  }
`;

export const Ticks = styled.div<{ $play: boolean }>`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;

  i {
    display: block;
    width: 1.5px;
    height: 9px;
    background: currentColor;
    opacity: 0.45;
    transform-origin: bottom;
    /* 짚은 둘레의 눈금이 솟는다. 솟는 높이는 Cover 가 적는다. */
    transition: transform 160ms ${EASE};
    /* 들어올 때 왼쪽부터 차례로 일어선다. 끝난 뒤에는 붙들지 않는다(backwards). */
    animation: ${stand} ${(p) => (p.$play ? 520 : 380)}ms ${EASE} backwards;
  }
  i[data-past] {
    opacity: 0.85;
  }
  i[data-kind="due"] {
    width: 2px;
    height: 22px;
    opacity: 1;
  }
  i[data-kind="today"] {
    width: 4px;
    height: 38px;
    opacity: 1;
    border-radius: 2px 2px 0 0;
    background: #f7941e;
  }

  ${WIDE} {
    i {
      height: 12px;
    }
    i[data-kind="due"] {
      height: 30px;
    }
    i[data-kind="today"] {
      height: 52px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
      transition: none;
    }
  }
`;

/*
 * 눈금을 짚으면 따라오는 바늘. 그날이 며칠인지, 무슨 날인지 말한다.
 * 자리를 left 로 옮기지 않고 transform 으로 민다 - 마우스를 따라 매번 다시 배치하지 않게.
 */
export const Probe = styled.div`
  display: none;

  ${WIDE} {
    display: block;
    position: absolute;
    z-index: 2;
    left: 0;
    bottom: 0;
    width: 0;
    pointer-events: none;
    opacity: 0;
    transition:
      transform 140ms ${EASE},
      opacity ${DUR.hover}ms ${EASE};

    &[data-on] {
      opacity: 1;
    }
    i {
      position: absolute;
      left: -1px;
      bottom: 0;
      width: 2px;
      height: ${RULER.wide + 2}px;
      border-radius: 1px 1px 0 0;
      background: currentColor;
    }
    span {
      position: absolute;
      bottom: ${RULER.wide + 8}px;
      left: 0;
      white-space: nowrap;
      font-size: 13.5px;
      font-weight: 650;
      transform: translateX(-50%);
    }
    &[data-edge="start"] span {
      transform: translateX(-4px);
    }
    &[data-edge="end"] span {
      transform: translateX(calc(-100% + 4px));
    }
    span b {
      ${posterLatin}
      font-variation-settings: "wdth" 80;
      font-weight: 700;
      font-size: 17px;
      margin-right: 7px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Mark = styled.a<{ $end?: boolean; $dim?: boolean }>`
  position: absolute;
  z-index: 1;
  bottom: 36px;
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  white-space: nowrap;
  opacity: ${(p) => (p.$dim ? 0.6 : 1)};
  transform: ${(p) => (p.$end ? "translateX(-100%)" : "translateX(-1px)")};
  transition: opacity ${DUR.hover}ms ${EASE};

  /* 갈 수 있는 날짜만 올렸을 때 진해진다. 아직 열리지 않은 회차는 글자일 뿐이다. */
  @media (hover: hover) {
    &[href]:hover {
      opacity: 1;
    }
    &[href]:hover b {
      text-decoration: underline;
      text-underline-offset: 4px;
      text-decoration-thickness: 2px;
    }
  }

  b {
    ${posterLatin}
    font-variation-settings: "wdth" 80;
    font-weight: 700;
    font-size: 17px;
    letter-spacing: -0.01em;
  }
  span {
    font-size: 12px;
    font-weight: 600;
    opacity: 0.72;
  }

  ${WIDE} {
    bottom: ${(p) => (p.$end ? "88px" : "62px")};
  }

  /* 좁은 화면에서는 눈금만 남기고 글자는 지금 회차와 행사일만 보여준다. */
  ${NARROW} {
    display: ${(p) => (p.$dim ? "none" : "inline-flex")};
    bottom: ${(p) => (p.$end ? "62px" : "44px")};

    b {
      font-size: 15px;
    }
  }
`;

/* ─── 색면 둘: 이번 주(잉크) · 여섯 팀(흰 면) ─────────────────────────── */

export const Pair = styled.div`
  display: grid;
  gap: 12px;
  /* 두 면이 차례로 올라온다. 왼쪽(할 일)이 먼저다. */
  ${stagger(70, 60)}

  ${WIDE} {
    grid-template-columns: 1.15fr 1fr;
  }
`;

/*
 * 잉크 면. 라이트에서는 검정 바탕에 흰 글자, 다크에서는 뒤집혀 밝은 바탕에
 * 검은 글자가 된다. 어느 쪽에서든 바닥과 가장 멀리 떨어진 면이다.
 */
export const InkField = styled.section`
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 30px;
  min-height: 260px;
  padding: 26px 24px 24px;
  background: var(--ink);
  color: var(--paper);
  ${squircle(30)}

  ${WIDE} {
    min-height: 300px;
    padding: 34px 38px 34px;
    ${squircle(36)}
  }
`;

export const Lead = styled.p`
  font-size: 14px;
  font-weight: 500;
  opacity: 0.62;
`;

export const Title = styled.h2`
  ${poster}
  margin-top: 10px;
  font-size: 34px;
  line-height: 1.14;
  letter-spacing: -0.04em;
  white-space: pre-line;

  ${WIDE} {
    font-size: clamp(38px, 3.6vw, 50px);
  }
`;

export const Foot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px 24px;

  p {
    font-size: 15px;
    line-height: 1.65;
    opacity: 0.82;
  }
  p strong {
    font-weight: 700;
    opacity: 1;
  }

  ${NARROW} {
    flex-direction: column;
    align-items: stretch;
  }
`;

const pillBase = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 52px;
  padding: 0 26px;
  border-radius: 999px;
  font-size: 15.5px;
  font-weight: 700;
  white-space: nowrap;
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
`;

/* 주된 행동. 주황 채움 위의 글자는 잉크다(흰 글자는 대비가 모자란다). */
export const FieldButton = styled.a`
  ${pillBase}
  background: var(--field);
  color: var(--on-field);
`;

/* 이미 끝낸 일에는 채우지 않은 버튼을 준다. 또 눌러야 할 것처럼 보이면 안 된다. */
export const GhostButton = styled.a`
  ${pillBase}
  box-shadow: inset 0 0 0 1.5px currentColor;
`;

export const Sub = styled.a`
  display: inline-block;
  margin-top: 8px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 4px;
  opacity: 0.82;
`;

export const StampSpot = styled.div`
  position: absolute;
  top: 22px;
  right: 22px;
  --stamp: var(--field);

  ${WIDE} {
    top: 30px;
    right: 34px;
  }
`;

export const SheetField = styled.section`
  display: flex;
  flex-direction: column;
  padding: 22px 22px 12px;
  background: var(--sheet);
  ${squircle(30)}

  ${WIDE} {
    padding: 28px 34px 16px;
    ${squircle(36)}
  }
`;

/* 흰 면 안의 줄들. 면이 올라온 뒤에 줄이 차례로 선다. */
export const FieldRows = styled.div`
  ${stagger(38, 160)}
`;

/*
 * 이번 주의 여섯 팀. 번호 여섯 개가 한 줄에 서고, 낸 팀은 채운 면, 쓰는 중인 팀은
 * 테두리, 아직 없는 팀은 옅은 글자다(DESIGN.md 7 - 상태는 면의 무게로 말한다).
 * 줄 전체가 트래커로 가는 링크다. 팀마다 따로 누를 곳이 아니다.
 */
export const Six = styled.a`
  display: grid;
  gap: 12px;
  ${press}

  p {
    font-size: 15px;
    line-height: 1.5;
    opacity: 0.82;
  }
  p strong {
    font-weight: 700;
    opacity: 1;
    font-variant-numeric: tabular-nums;
  }
  p span[data-go] {
    display: inline-block;
    margin-left: 6px;
    transition: transform ${DUR.hover}ms ${EASE};
  }
  @media (hover: hover) {
    &:hover p span[data-go] {
      transform: translateX(3px);
    }
  }
`;

export const SixRow = styled.span`
  display: flex;
  gap: 8px;
  ${stagger(45, 260)}
`;

export const SixChip = styled.span<{ $kind: "done" | "doing" | "none" }>`
  ${posterLatin}
  font-variation-settings: "wdth" 75;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 19px;
  line-height: 1;
  color: ${(p) => (p.$kind === "done" ? "var(--ink)" : "inherit")};
  background: ${(p) => (p.$kind === "done" ? "var(--paper)" : "transparent")};
  box-shadow: ${(p) => (p.$kind === "doing" ? "inset 0 0 0 1.5px currentColor" : "none")};

  /* 아직 없는 팀은 글자만 옅게. 면도 테두리도 없다. */
  > span {
    opacity: ${(p) => (p.$kind === "none" ? 0.42 : 1)};
  }
`;

export const FieldHead = styled.h3`
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
`;

/*
 * 로고 칸($logo)은 번호와 이름 사이에 선다. 로고를 올린 팀이 하나라도 있으면 모든 줄이
 * 이 칸을 둔다 - 올리지 않은 팀의 줄은 칸이 비고, 이름의 시작선은 여섯 줄이 같다.
 */
export const TeamRow = styled.a<{ $logo?: boolean }>`
  display: grid;
  grid-template-columns: ${(p) => (p.$logo ? "38px 40px minmax(0, 1fr) auto" : "38px minmax(0, 1fr) auto")};
  align-items: center;
  column-gap: 6px;
  min-height: 50px;

  /* 누를 수 있는 줄만 반응한다. 같은 모양을 누를 수 없는 줄(div)로도 쓴다. */
  &[href] {
    ${rowHover}
  }
  &[href]:active {
    opacity: 0.72;
  }
`;

export const TeamNo = styled.span`
  ${posterLatin}
  font-variation-settings: "wdth" 75;
  font-size: 25px;
  line-height: 1;
`;

/* 줄 안의 로고 칸. 타일은 칸의 왼쪽에 붙고, 남는 너비가 이름과의 사이가 된다. */
export const TeamMark = styled.span`
  display: flex;
  align-items: center;
`;

export const TeamName = styled.span`
  min-width: 0;
  /* 이름이 길어 끝까지 차도 오른쪽의 상태 글자와 한 구절로 붙어 읽히지 않게 한다. */
  padding-right: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  color: var(--ink-2);

  b {
    margin-right: 8px;
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--ink);
  }
`;

/*
 * 상태는 세 가지를 면의 무게로 가른다. 낸 것은 잉크로 채우고, 쓰는 중은 옅은
 * 면, 아직 없는 것은 글자만. 색을 쓰지 않아도 한눈에 순서가 읽힌다.
 */
export const Status = styled.span<{ $kind: "done" | "doing" | "none" }>`
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: ${(p) => (p.$kind === "none" ? "0" : "0 13px")};
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: ${(p) => (p.$kind === "none" ? 450 : 650)};
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: ${(p) =>
    p.$kind === "done" ? "var(--paper)" : p.$kind === "doing" ? "var(--ink-2)" : "var(--ink-3)"};
  background: ${(p) =>
    p.$kind === "done" ? "var(--ink)" : p.$kind === "doing" ? "var(--sunken)" : "transparent"};
`;

/* ─── 아래: 줄로만 나눈 목록 ──────────────────────────────────────────── */

/*
 * 색면 아래는 면 없이 줄로만 나눈다. 왼쪽 시작선은 색면 안의 글자 시작선과
 * 같다(바깥 여백 + 색면 안쪽 여백). 선이 하나로 이어져야 정돈되어 보인다.
 */
export const Body = styled.div`
  display: grid;
  row-gap: 56px;
  padding: 52px 34px 0;

  ${WIDE} {
    grid-template-columns: repeat(12, 1fr);
    column-gap: 24px;
    row-gap: 72px;
    padding: 76px 62px 0;
  }
`;

export const SectionHead = styled.h3`
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;

  span {
    margin-left: 8px;
    font-size: 14px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

/*
 * 아래 구역은 화면에 들어올 때 한 번 올라온다(DESIGN.md 10). 접힌 아래쪽이
 * 처음부터 다 그려져 있으면 내려갔을 때 아무 일도 일어나지 않는다.
 */
export const Half = styled.section<{ $right?: boolean }>`
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity ${DUR.enter}ms ${EASE},
    transform ${DUR.enter}ms ${EASE};

  &[data-shown] {
    opacity: 1;
    transform: none;
  }
  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
    transform: none;
    transition: none;
  }

  ${WIDE} {
    grid-column: ${(p) => (p.$right ? "7 / span 6" : "1 / span 6")};
  }
`;

export const PlainRow = styled.a`
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: baseline;
  gap: 16px;
  padding: 15px 0;
  border-bottom: 1px solid var(--line);
  font-size: 15px;

  &[href] {
    ${rowHover}
  }
  &[href]:active {
    opacity: 0.72;
  }

  b {
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  small {
    display: block;
    margin-top: 3px;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--ink-3);
  }
  > span:last-child {
    font-size: 14px;
    color: var(--ink-3);
    white-space: nowrap;
  }
`;

export const Criteria = styled.ol`
  list-style: none;
  counter-reset: c;

  li {
    counter-increment: c;
    display: grid;
    grid-template-columns: 34px 1fr;
    align-items: baseline;
    padding: 15px 0;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
    line-height: 1.5;
  }
  li::before {
    content: counter(c);
    ${posterLatin}
    font-variation-settings: "wdth" 75;
    font-size: 19px;
    line-height: 1;
  }
`;

export const Note = styled.p`
  margin-top: 14px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-3);
`;

/* 줄 끝: 상태(또는 날짜)와 화살표. 화살표는 올렸을 때 나온다. */
export const RowEnd = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;

  /*
     화살표는 줄의 오른쪽 끝 바깥에 선다. 줄 안에 자리를 잡아 두면 화살표가 있는
     줄과 없는 줄의 상태가 서로 다른 세로선에 놓인다.
  */
  position: relative;

  [data-go] {
    display: none;
    position: absolute;
    left: calc(100% + 6px);
    top: 50%;
    margin-top: -8px;
    color: var(--ink-2);
  }
  @media (hover: hover) {
    [data-go] {
      display: block;
    }
  }
`;

/* 색면 자리 표시. 실제 면과 같은 크기, 같은 모서리로 서 있다가 내용이 그 위에 올라온다. */
export const Ghost = styled.div<{ $tone: "field" | "ink" | "sheet" }>`
  background: ${(p) =>
    p.$tone === "field" ? "var(--field)" : p.$tone === "ink" ? "var(--ink)" : "var(--sheet)"};
  opacity: ${(p) => (p.$tone === "sheet" ? 1 : 0.92)};
  ${squircle(30)}

  ${WIDE} {
    ${(p) => squircle(p.$tone === "field" ? 40 : 36)}
  }
`;
