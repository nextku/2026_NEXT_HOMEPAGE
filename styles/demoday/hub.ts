import styled, { css, keyframes } from "styled-components";

import { EASE, NARROW, WIDE, poster, posterLatin, squircle } from "./base";
import { SEA } from "./sea";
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

export const Field = styled.div`
  position: relative;
  /* 안의 층(풍경, 글자, 배, 물, 날짜)이 이 안에서만 앞뒤를 다투게 한다. */
  z-index: 0;
  overflow: hidden;
  background: var(--field);
  color: var(--on-field);
  padding: 22px 22px 0;
  ${squircle(30)}

  ${WIDE} {
    /* 위쪽 96px 은 떠 있는 내비게이션이 지나가는 자리다. */
    padding: 96px 44px 0;
    ${squircle(40)}
  }
`;

export const Facts = styled.dl`
  position: relative;
  z-index: 1;
  display: grid;
  gap: 10px 48px;
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;

  ${WIDE} {
    grid-template-columns: repeat(3, max-content);
  }

  dt {
    font-size: 13px;
    font-weight: 500;
    opacity: 0.62;
    margin-bottom: 2px;
  }

  ${NARROW} {
    grid-template-columns: 1fr 1fr;

    /* 행사 이름은 위 한 줄이 이미 말한다. 좁은 화면에서는 일시와 장소만. */
    > div:first-child {
      display: none;
    }
  }
`;

const rise = keyframes`
  from { transform: translateY(18%); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
`;

export const Big = styled.div<{ $play: boolean }>`
  position: relative;
  z-index: 1;
  display: flex;
  margin-top: 26px;

  ${NARROW} {
    flex-direction: column;
    gap: 2px;
  }
  ${WIDE} {
    align-items: flex-end;
    justify-content: space-between;
    margin-top: 44px;
  }

  > * {
    ${(p) =>
      p.$play &&
      css`
        animation: ${rise} 700ms ${EASE} backwards;
      `}
  }
  > *:nth-child(2) {
    animation-delay: 90ms;
  }

  @media (prefers-reduced-motion: reduce) {
    > * {
      animation: none;
    }
  }
`;

export const Ko = styled.h1`
  ${poster}
  font-size: 31vw;
  line-height: 0.9;
  letter-spacing: -0.045em;
  margin-left: -0.03em;

  ${WIDE} {
    font-size: clamp(140px, 17.5vw, 240px);
    line-height: 0.86;
  }
`;

/* 글자 수가 늘면(D-DAY) 그만큼 줄인다. 네 글자일 때를 기준으로 잡은 크기다. */
export const Dd = styled.div<{ $chars: number }>`
  ${posterLatin}
  font-size: ${(p) => (39 * 4) / Math.max(p.$chars, 4)}vw;
  letter-spacing: -0.035em;
  margin-left: -0.02em;
  /*
     줄 높이를 글자 높이보다 좁게 잡던 것(0.82)을 상자의 높이로 옮겼다. 숫자 칸은 넘치는
     것을 잘라야 하는데(굴러 지나가는 숫자), 줄 높이가 좁으면 글자의 위아래가 함께 잘린다.
     안의 조각들은 1em 높이 그대로 두고, 이 상자가 그 가운데 0.82em 만 자리로 친다.
  */
  display: flex;
  align-items: center;
  height: 0.82em;
  line-height: 1;
  white-space: nowrap;

  ${WIDE} {
    font-size: ${(p) =>
      `clamp(${(176 * 4) / Math.max(p.$chars, 4)}px, ${(22.5 * 4) / Math.max(p.$chars, 4)}vw, ${(308 * 4) / Math.max(p.$chars, 4)}px)`};
    height: 0.78em;
    margin: 0 -0.02em 0 0;
  }
`;

/*
 * 숫자 한 자리의 칸.
 *
 * 숫자마다 폭이 달라서(1 은 좁고 0 은 넓다) 그대로 적으면 숫자가 바뀔 때마다 앞의 "D-" 가
 * 좌우로 밀린다(2026-12-02, 대표가 짚었다). 칸의 폭을 0 의 폭(1ch)으로 고정하고 숫자를
 * 그 가운데에 놓는다. 칸 안에는 0~9 가 세로로 서 있고, 값이 바뀌면 그 줄이 굴러 올라간다.
 */
export const Digit = styled.span`
  display: block;
  width: 1ch;
  height: 1em;
  margin-left: -0.035em;
  overflow: hidden;

  > span {
    display: block;
    transition: transform 260ms ${EASE};
    will-change: transform;
  }
  > span > i {
    display: block;
    height: 1em;
    line-height: 1;
    font-style: normal;
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    > span {
      transition: none;
    }
  }
`;

const stand = keyframes`
  from { transform: scaleY(0); }
  to   { transform: scaleY(1); }
`;

/*
 * 눈금자가 놓인 자리가 곧 바다다(styles/demoday/sea.ts). 이 높이가 수평선이고, 눈금은
 * 바닥에서 올라와 물 아래에 비치며, 날짜 글자는 먼바다 위에 선다.
 * z-index 를 주지 않는다 - 안의 눈금 · 날짜 · 바늘이 배 · 물과 따로따로 앞뒤를 정해야 한다.
 */
export const Ruler = styled.div`
  position: relative;
  height: ${SEA.narrow.horizon}px;
  margin: 22px -22px 0;
  padding: 0 22px;

  ${WIDE} {
    height: ${SEA.wide.horizon}px;
    margin: 36px -44px 0;
    padding: 0 44px;
  }
`;

export const Ticks = styled.div<{ $play: boolean }>`
  position: absolute;
  z-index: 1;
  left: 22px;
  right: 22px;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;

  ${WIDE} {
    left: 44px;
    right: 44px;
  }

  i {
    display: block;
    width: 1.5px;
    height: 9px;
    background: currentColor;
    /* 남은 날은 옅게, 지나온 날은 진하게. 얼마나 왔는지가 눈금만 봐도 보인다. */
    opacity: 0.45;
    transform-origin: bottom;
    /*
       들어올 때 왼쪽부터 차례로 일어선다. 끝난 뒤에는 붙들지 않는다(backwards) - 그래야
       물결에 일렁이고 짚으면 솟을 수 있다. 그 움직임은 Sea.tsx 가 매 장면 적으므로
       여기에 transition 을 걸지 않는다(걸면 한 박자씩 늦는다).
    */
    animation: ${stand} ${(p) => (p.$play ? 520 : 380)}ms ${EASE} backwards;
  }
  i[data-past] {
    opacity: 0.85;
  }
  /* 마감은 수면 바로 아래까지 올라온다. */
  i[data-kind="due"] {
    width: 2px;
    height: 22px;
    opacity: 1;
  }
  /* 오늘은 물 위로 솟은 말뚝이다. 배가 그 뒤에 와 선다. */
  i[data-kind="today"] {
    width: 4px;
    height: 38px;
    opacity: 1;
    border-radius: 2px 2px 0 0;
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
    }
  }
`;

/* 글자도 눈금과 같은 안쪽 폭을 기준으로 놓는다. 그래야 날짜가 제 눈금 위에 선다. */
export const Marks = styled.div`
  position: absolute;
  z-index: 4;
  inset: 0 22px;
  /* 이 상자는 바다 전체를 덮는다. 날짜 글자만 눌리고 나머지는 아래의 배가 받는다. */
  pointer-events: none;

  > * {
    pointer-events: auto;
  }

  ${WIDE} {
    inset: 0 44px;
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
    z-index: 5;
    left: 44px;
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
      height: ${SEA.wide.horizon + 2}px;
      border-radius: 1px 1px 0 0;
      background: currentColor;
    }
    /*
       날짜 줄보다 위, 수평선 바로 위의 하늘에 선다. 표지 어디서든 짚을 수 있게 되면서
       날짜 글자를 흐리게 물리던 방식은 뺐다(누를 것이 늘 흐려진다).
    */
    span {
      position: absolute;
      bottom: ${SEA.wide.horizon + 8}px;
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
  bottom: 36px;
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  white-space: nowrap;
  /* 먼바다는 하늘보다 짙다. 흐린 날짜가 묻히지 않게 조금 더 진하게 둔다. */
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

export const TeamRow = styled.a`
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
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

export const TeamName = styled.span`
  min-width: 0;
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
