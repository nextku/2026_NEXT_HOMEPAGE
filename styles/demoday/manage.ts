import styled from "styled-components";

import { EASE, NARROW, WIDE, posterLatin, squircle } from "./base";
import { fade as fadeIn, rise as riseIn } from "./motion";

/*
 * 운영 화면의 조판.
 *
 * 설정이 다섯 묶음이다. 묶음마다 상자에 넣으면 설정 앱의 카드 격자가 되므로,
 * 다른 화면과 같이 가는 줄 하나와 여백으로만 나눈다(DESIGN.md 5, 13). 한 줄은
 * "무엇인가 · 지금 값 · 바꾸는 손잡이" 순서로 읽힌다.
 */

const RAIL = "@media (min-width: 1180px)";

/*
 * 묶음 사이를 오가는 길.
 *
 * 넓은 화면에서는 본문 왼쪽의 빈 자리에 조용히 선다. 처음에는 본문 맨 위에 같은
 * 크기의 알약 여섯 개로 놓여 있었는데, 이 화면에서 가장 먼저 보이는 것이 "무엇을
 * 해야 하는가" 가 아니라 목차였다. 목차는 옆으로 빼고 글자로만 둔다 - 지금 보고
 * 있는 묶음만 잉크색으로 선다(옆에 색 막대를 세우지 않는다).
 */
export const Rail = styled.nav`
  display: none;

  ${RAIL} {
    position: fixed;
    top: 138px;
    /*
       본문(760px)의 왼쪽 바깥. 글자를 오른쪽으로 붙여 본문의 시작선 가까이에 세운다 -
       왼쪽으로 붙이면 본문과 사이가 멀어 화면 끝에 따로 떨어진 것처럼 보인다.
       화면이 좁아지면 화면 끝에서 20px 을 지킨다.
    */
    left: max(20px, calc(50% - 380px - 190px));
    display: grid;
    width: 150px;
    ${fadeIn(140)}

    a {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      height: 34px;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink-3);
      transition: color 160ms ${EASE};
    }
    a[aria-current="true"] {
      font-weight: 700;
      color: var(--ink);
    }
    @media (hover: hover) {
      a:hover {
        color: var(--ink);
      }
    }
  }
`;

/* 좁은 화면에서의 같은 길. 옆에 둘 자리가 없어 본문 위에 가로로 넘기는 줄로 둔다. */
export const Index = styled.nav`
  display: flex;
  gap: 6px;
  margin: 0 -22px;
  padding: 0 22px;
  overflow-x: auto;
  scrollbar-width: none;

  ${WIDE} {
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
  }
  ${RAIL} {
    display: none;
  }

  a {
    flex: none;
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    background: var(--sunken);
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
    white-space: nowrap;
    transition: transform 120ms ${EASE};
  }
  a:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    a {
      height: 44px;
      padding: 0 16px;
    }
  }
`;

/*
 * 지금 챙길 것. 이 화면에서 가장 먼저 읽히는 자리다.
 *
 * 운영 화면을 여는 까닭은 대개 넷 가운데 하나(마감 옮기기, 평가자 정하기, 메일
 * 확인, 감점 빼기)이고, 그 가운데 "지금 안 하면 탈이 나는 것" 은 화면이 먼저
 * 말해 줄 수 있다. 챙길 것이 없으면 이 자리는 그려지지 않는다.
 */
export const Todo = styled.section`
  margin-top: 36px;

  ${RAIL} {
    margin-top: 0;
  }
`;

export const TodoRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  ${riseIn(60)}

  &:nth-child(3) {
    animation-delay: 100ms;
  }
  &:nth-child(n + 4) {
    animation-delay: 140ms;
  }

  b {
    display: block;
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    word-break: keep-all;
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--ink-3);
    word-break: keep-all;
  }
`;

export const Section = styled.section`
  margin-top: 52px;
  /* 위의 줄로 건너왔을 때 떠 있는 내비게이션에 가리지 않게. */
  scroll-margin-top: 24px;

  ${WIDE} {
    margin-top: 68px;
    scroll-margin-top: 104px;
  }

  /* 머리 바로 아래의 첫 묶음. 좁은 화면에서는 위에 목차 줄이 있고, 넓은 화면에서는 머리에 바로 붙는다. */
  &:first-of-type {
    margin-top: 36px;
  }
  ${RAIL} {
    &:first-of-type {
      margin-top: 0;
    }
  }
`;

export const Head = styled.h2`
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 17px;
  font-weight: 750;
  letter-spacing: -0.025em;

  span {
    margin-left: 10px;
    font-size: 14px;
    font-weight: 450;
    letter-spacing: -0.012em;
    color: var(--ink-3);
  }

  ${NARROW} {
    span {
      display: block;
      margin: 4px 0 0;
      line-height: 1.5;
    }
  }
`;

/* ─── 한 줄 ───────────────────────────────────────────────────────────── */

/* 회차 줄: 회차 · 내용 · 손잡이. 좁은 화면에서도 한 줄을 지킨다. */
export const Row = styled.div`
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 8px;
  min-height: 62px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);

  ${NARROW} {
    grid-template-columns: 52px minmax(0, 1fr) auto;
  }

  &[data-dim] {
    color: var(--ink-3);
  }
`;

/* 공개된 회차의 줄. 더는 바꿀 수 없는 기록이라 한 단계 가라앉힌다. */
const dimmed = `
  color: var(--ink-3);
`;

/*
 * 회차 하나의 줄들(마감 줄 + 평가 줄). 둘이 한 덩어리로 읽히게 사이에는 줄을
 * 긋지 않고 덩어리 아래에만 긋는다. 화면이 열릴 때 위에서부터 차례로 올라온다.
 */
export const RoundRows = styled.div<{ $i: number; $dim?: boolean }>`
  padding: 4px 0 6px;
  border-bottom: 1px solid var(--line);
  /* 위의 "지금 챙길 것" 에서 건너왔을 때 떠 있는 내비게이션에 가리지 않게. */
  scroll-margin-top: 24px;
  ${(p) => riseIn(60 + Math.min(p.$i, 7) * 40)}
  ${(p) => (p.$dim ? dimmed : "")}

  > div {
    border-bottom: 0;
  }

  ${WIDE} {
    scroll-margin-top: 104px;
  }
`;

/* 회차 줄 아래에 붙는 둘째 줄: 누가 평가하고 어떻게 공개하는가. */
export const SubRow = styled.div`
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 8px;
  min-height: 52px;
  padding: 0 0 6px;

  > span:first-child {
    font-size: 13.5px;
    color: var(--ink-3);
  }

  ${NARROW} {
    grid-template-columns: 52px minmax(0, 1fr) auto;
  }
`;

/* 줄 아래에 펼쳐지는 손잡이(평가자 고르기). 회차 번호 칸만큼 들여 줄의 글자 시작선에 맞춘다. */
export const Inline = styled.div`
  padding: 8px 0 18px;
  border-bottom: 1px solid var(--line);

  ${WIDE} {
    padding-left: 72px;
  }
`;

export const RoundNo = styled.span`
  ${posterLatin}
  font-variation-settings: "wdth" 75;
  font-size: 23px;
  line-height: 1;

  small {
    margin-left: 2px;
    font-family: var(--f-ui);
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
  }
`;

export const Text = styled.span`
  min-width: 0;
  display: grid;
  gap: 2px;
  font-size: 15px;
  line-height: 1.5;

  > b {
    font-weight: 650;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  > small {
    font-size: 13.5px;
    color: var(--ink-3);
    word-break: keep-all;
  }
  /* 날짜와 시각은 한 덩어리로 넘어간다. */
  > small time {
    white-space: nowrap;
  }
  /* 아직 정해지지 않은 값. 굵게 두면 정해진 것과 구별되지 않는다. */
  > b.unset {
    font-weight: 450;
    color: var(--ink-3);
  }
  /* 감점처럼 눈에 띄어야 하는 한마디. 배지로 만들지 않고 글자색만 준다. */
  > small em,
  > b em {
    font-style: normal;
    font-weight: 600;
    color: var(--stamp);
    white-space: nowrap;
  }
`;

export const Side = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
`;

/*
 * 줄 끝의 작은 동작(옮기기, 감점 빼기). 좁은 화면에서는 보이는 크기를 44px 로
 * 키우고, 누르는 자리는 위아래로 2px 씩 더 잡아 48px 을 채운다.
 */
export const Act = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--sunken);
  font-size: 13.5px;
  font-weight: 650;
  white-space: nowrap;
  transition: transform 120ms ${EASE}, opacity 120ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.5;
  }

  ${NARROW} {
    height: 44px;
    padding: 0 16px;

    &::before {
      content: "";
      position: absolute;
      inset: -2px 0;
    }
  }
`;

/* 설정 한 줄: 왼쪽에 이름과 설명, 오른쪽에 손잡이. 좁으면 손잡이가 아래로 내려간다. */
export const Setting = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px 24px;
  padding: 18px 0;
  border-bottom: 1px solid var(--line);

  h3 {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  p {
    margin-top: 3px;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--ink-3);
    word-break: keep-all;
  }
`;

/* 넓은 손잡이(네 칸 고르기)는 좁은 화면에서 설명 아래로 내려 화면 폭을 다 쓴다. */
export const SettingWide = styled(Setting)`
  > div:last-child {
    width: 268px;
  }

  ${NARROW} {
    grid-template-columns: minmax(0, 1fr);

    > div:last-child {
      width: 100%;
    }
  }
`;

/* 손잡이 옆에 붙는 실패 안내. 어느 설정이 실패했는지 그 자리에서 보여야 한다. */
export const Bad = styled.p`
  grid-column: 1 / -1;
  margin-top: 0 !important;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--danger) !important;
`;

export const Empty = styled.p`
  padding: 22px 0;
  border-bottom: 1px solid var(--line);
  font-size: 14.5px;
  color: var(--ink-3);
`;

export const Note = styled.p`
  padding: 12px 0 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-3);
  word-break: keep-all;

  a {
    font-weight: 650;
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

/* ─── 마감을 옮기는 자리 ──────────────────────────────────────────────── */

export const Editor = styled.div`
  padding: 20px 0 22px;
  border-bottom: 1px solid var(--line);

  ${WIDE} {
    display: grid;
    grid-template-columns: 308px minmax(0, 1fr);
    column-gap: 40px;
    align-items: start;
    padding-left: 72px;
  }
`;

export const Cal = styled.div`
  width: 100%;
  max-width: 336px;
`;

export const CalHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;

  b {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  span {
    display: flex;
    gap: 4px;
  }
  button {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--sunken);
    transition: transform 120ms ${EASE};
  }
  button:active {
    transform: scale(0.94);
  }

  ${NARROW} {
    button {
      width: 44px;
      height: 44px;
    }
  }
`;

export const CalGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  row-gap: 2px;

  > span {
    display: grid;
    place-items: center;
    height: 30px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink-3);
  }
`;

/*
 * 날짜 한 칸. 고른 날은 잉크로 차고, 오늘은 테두리만 선다. 다른 회차의 마감일은
 * 아래에 짧은 줄을 그어 둔다 - 옮기려는 날이 앞뒤 회차와 얼마나 떨어지는지 보인다.
 */
export const Day = styled.button<{ $on: boolean; $today: boolean; $mark: boolean }>`
  position: relative;
  display: grid;
  place-items: center;
  justify-self: center;
  width: 40px;
  height: 40px;
  font-size: 14.5px;
  font-weight: ${(p) => (p.$on ? 750 : 500)};
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "transparent")};
  box-shadow: ${(p) => (p.$today && !p.$on ? "inset 0 0 0 1.5px var(--line-strong)" : "none")};
  transition: transform 120ms ${EASE};
  ${squircle(12)}

  &::after {
    content: "";
    position: absolute;
    left: 13px;
    right: 13px;
    bottom: 6px;
    height: 2px;
    border-radius: 2px;
    background: ${(p) => (p.$mark ? (p.$on ? "var(--paper)" : "var(--ink-3)") : "transparent")};
  }
  &:active {
    transform: scale(0.94);
  }
  @media (hover: hover) {
    &:hover {
      background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
    }
  }

  ${NARROW} {
    width: 44px;
    height: 44px;
  }
`;

export const Form = styled.div`
  margin-top: 20px;

  ${WIDE} {
    margin-top: 0;
  }

  h3 {
    font-size: 14px;
    font-weight: 650;
    color: var(--ink-3);
  }
  h3 + * {
    margin-top: 8px;
  }
`;

/* 무엇으로 바뀌는지 미리 읽어 주는 자리. 저장을 누르기 전에 결과를 알게 한다. */
export const Preview = styled.dl`
  margin-top: 20px;
  font-size: 14.5px;
  line-height: 1.6;

  > div {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr);
    gap: 8px;
    padding: 9px 0;
    border-top: 1px solid var(--line);
  }
  > div:last-child {
    border-bottom: 1px solid var(--line);
  }
  dt {
    color: var(--ink-3);
  }
  dd {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    word-break: keep-all;
  }
  dd small {
    display: block;
    font-size: 13.5px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

export const Warn = styled.div`
  margin-top: 14px;
  padding: 12px 14px;
  background: var(--sunken);
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: keep-all;
  ${squircle(14)}

  b {
    display: block;
    color: var(--ink);
  }
`;

export const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 18px;

  ${NARROW} {
    > * {
      flex: 1;
    }
  }
`;

/* ─── 알림 메일 ───────────────────────────────────────────────────────── */

export const Pair = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 20px;
  font-size: 14px;
  color: var(--ink-3);

  /* 이름표와 손잡이는 한 덩어리다. 줄이 바뀔 때 이름표만 윗줄에 남으면 안 된다. */
  > span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
`;

/* 보낸 기록 한 줄. 누르면 받은 주소가 펼쳐진다. 주소는 접어 둔 채로는 보이지 않는다. */
export const LogRow = styled.button`
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 8px;
  width: 100%;
  min-height: 62px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  text-align: left;

  > svg {
    color: var(--ink-3);
    transition: transform 180ms ${EASE};
  }
  &[aria-expanded="true"] > svg {
    transform: rotate(180deg);
  }

  ${NARROW} {
    grid-template-columns: 52px minmax(0, 1fr) auto;
  }
`;

export const Addresses = styled.ul`
  list-style: none;
  padding: 12px 0 16px 72px;
  border-bottom: 1px solid var(--line);
  font-size: 13.5px;
  line-height: 1.9;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;

  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  li span:first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li span:last-child {
    flex: none;
    color: var(--ink-3);
  }

  ${NARROW} {
    padding-left: 0;
  }
`;

/* ─── 팀 구성 ─────────────────────────────────────────────────────────── */

export const Members = styled.span`
  min-width: 0;
  display: grid;
  gap: 3px;
  font-size: 15px;
  line-height: 1.6;

  > b {
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  > span {
    color: var(--ink-2);
    word-break: keep-all;
  }
  /* 아직 가입하지 않은 사람. 흐리게 두고 한마디를 붙인다. */
  > span i {
    font-style: normal;
    color: var(--ink-3);
  }
  > span i small {
    margin-left: 4px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--stamp);
  }
`;
