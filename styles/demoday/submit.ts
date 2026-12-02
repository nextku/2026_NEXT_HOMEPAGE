import styled, { css, keyframes } from "styled-components";

import { EASE, NARROW, WIDE, posterLatin, squircle } from "./base";
import { fade, press, rise, stagger } from "./motion";

/*
 * 제출물 화면의 조판.
 *
 * 내는 것이 세 가지뿐이라 카드로 나누지 않는다. 한 가지가 한 구역이고, 구역은
 * 가는 줄 하나와 여백으로만 갈린다(DESIGN.md 5). 파일은 상자에 담지 않고 한 줄로
 * 적는다 - 이름이 먼저 읽히고, 누가 언제 올렸는지는 그 아래 작은 글이다.
 */

/* ─── 한 가지 제출물 ──────────────────────────────────────────────────── */

/* 구역들이 위에서부터 차례로 올라온다. 처음 그릴 때 한 번이다. */
export const Sections = styled.div`
  ${stagger(60, 40)}
`;

export const Deliver = styled.section<{ $dropping: boolean; $slot?: boolean }>`
  position: relative;
  padding: ${(p) => (p.$slot ? "20px 0 22px" : "26px 0 32px")};
  border-top: 1px solid var(--line);
  /* 개요에서 닻으로 올 때 떠 있는 내비게이션에 가리지 않게. */
  scroll-margin-top: 96px;

  ${WIDE} {
    padding: ${(p) => (p.$slot ? "22px 0 24px" : "32px 0 42px")};
  }

  /*
     파일을 끌고 올라오면 놓을 자리를 점선으로 두른다. 구역 전체가 받는 자리라,
     버튼을 겨냥하지 않아도 된다.
  */
  ${(p) =>
    p.$dropping &&
    css`
      border-top-color: transparent;

      &::after {
        content: "";
        position: absolute;
        inset: 4px -12px 8px;
        border: 1.5px dashed var(--line-strong);
        pointer-events: none;
        ${squircle(20)}
      }
    `}
`;

export const DeliverHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 16px;

  h2 {
    font-size: 19px;
    font-weight: 750;
    letter-spacing: -0.025em;
  }

  ${WIDE} {
    h2 {
      font-size: 21px;
    }
  }
`;

/* 마감. 가까워지면 글자가 진해진다. 색을 바꾸지 않고 무게로 말한다. */
export const Due = styled.span<{ $near: boolean }>`
  font-size: 14px;
  font-weight: ${(p) => (p.$near ? 650 : 450)};
  color: ${(p) => (p.$near ? "var(--ink)" : "var(--ink-3)")};
  font-variant-numeric: tabular-nums;
`;

export const About = styled.p<{ $slot?: boolean }>`
  margin-top: ${(p) => (p.$slot ? 4 : 8)}px;
  max-width: 56ch;
  font-size: ${(p) => (p.$slot ? 14.5 : 15)}px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: keep-all;
`;

/* ─── 팀 로고 묶음: 세 칸 ─────────────────────────────────────────────── */

/*
 * 팀 로고는 한 가지 제출물이고 그 안에 칸이 셋이다. 묶음의 머리가 무엇을 왜
 * 세 가지로 받는지 말하고, 칸은 가는 줄로만 갈린다. 칸을 카드로 세우지 않는다.
 */
export const Group = styled.section`
  padding: 26px 0 10px;
  border-top: 1px solid var(--line);
  scroll-margin-top: 96px;

  ${WIDE} {
    padding: 32px 0 18px;
  }
`;

export const Slots = styled.div`
  margin-top: 20px;

  ${WIDE} {
    /* 칸은 묶음의 머리보다 한 단 들어가 선다. 묶음에 딸린 것임이 자리로 읽힌다. */
    margin-left: 28px;
  }
`;

export const SlotHead = styled.div`
  display: flex;
  align-items: baseline;
  gap: 10px;

  h3 {
    font-size: 17px;
    font-weight: 750;
    letter-spacing: -0.025em;
  }
  /* 낸 칸의 표시. 색을 쓰지 않고 글자의 무게로 말한다. */
  span {
    font-size: 13px;
    font-weight: 650;
    color: var(--ink-2);
    ${fade()}
  }
`;

/* 화면 머리의 한 줄: 몇 가지 가운데 몇 가지를 냈는가. */
export const Progress = styled.p`
  margin-top: 14px;
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;

  span {
    font-weight: 450;
    color: var(--ink-2);
  }

  + p {
    margin-top: 6px;
  }
`;

export const Formats = styled.p`
  margin-top: 4px;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Label = styled.p`
  margin-top: 24px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-3);
`;

export const None = styled.p`
  margin-top: 24px;
  font-size: 15px;
  color: var(--ink-3);
`;

/* ─── 파일 한 줄 ──────────────────────────────────────────────────────── */

export const FileRow = styled.div<{ $old?: boolean; $slot?: boolean }>`
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  align-items: start;
  column-gap: 8px;
  padding: ${(p) => (p.$old ? "12px 0" : "10px 0 4px")};
  margin-top: ${(p) => (p.$slot ? 8 : 0)}px;
  ${(p) => !p.$old && rise()}
  ${(p) =>
    p.$old &&
    css`
      border-top: 1px solid var(--line);
    `}

  > svg {
    margin-top: 2px;
    color: ${(p) => (p.$old ? "var(--ink-3)" : "var(--ink-2)")};
  }
`;

export const FileText = styled.div<{ $old?: boolean }>`
  min-width: 0;

  /* 파일 이름은 자르지 않고 두 줄까지 꺾는다. 잘린 이름을 볼 다른 길이 없다. */
  b {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
    line-height: 1.4;
    font-size: ${(p) => (p.$old ? "14.5px" : "15.5px")};
    font-weight: ${(p) => (p.$old ? 600 : 700)};
    letter-spacing: -0.02em;
    color: ${(p) => (p.$old ? "var(--ink-2)" : "var(--ink)")};
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
  p {
    margin-top: 6px;
    font-size: 14.5px;
    line-height: 1.6;
    color: var(--ink-2);
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
`;

/* 받기. 조용한 알약이다. 이 화면의 주된 동작은 올리기이지 받기가 아니다. */
export const Get = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px 0 12px;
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
    opacity: 0.55;
  }

  ${NARROW} {
    height: 48px;
    padding: 0 16px 0 14px;
  }
`;

/* ─── 올리기 ──────────────────────────────────────────────────────────── */

export const Controls = styled.div<{ $slot?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: ${(p) => (p.$slot ? 14 : 20)}px;

  > span {
    font-size: 13.5px;
    color: var(--ink-3);
  }

  ${NARROW} {
    /* 좁은 화면에서는 끌어다 놓을 일이 없다. 안내를 지우고 버튼을 폭에 맞춘다. */
    > span {
      display: none;
    }
    > button {
      flex: 1;
    }
  }
`;

const pill = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 46px;
  padding: 0 22px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  transition: transform 120ms ${EASE}, opacity 120ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.45;
  }

  ${NARROW} {
    height: 50px;
  }
`;

/* 파일 고르기. 잉크 면이다. 주황은 "올리기" 한 곳에만 쓴다. */
export const Pick = styled.button`
  ${pill}
  background: var(--ink);
  color: var(--paper);
`;

/* 조용한 올리기. 이미 낸 것을 바꾸거나, 묶음 안의 칸에서 쓴다. */
export const PickQuiet = styled.button`
  ${pill}
  height: 42px;
  padding: 0 18px 0 16px;
  font-size: 14.5px;
  background: var(--sunken);
  color: var(--ink);

  ${NARROW} {
    height: 48px;
  }
`;

export const Send = styled.button`
  ${pill}
  background: var(--field);
  color: var(--on-field);
`;

export const Cancel = styled.button`
  ${pill}
  padding: 0 18px;
  color: var(--ink);

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: rgba(128, 128, 128, 0.16);
    }
  }
`;

const slide = keyframes`
  from { transform: translateX(-100%); }
  to   { transform: translateX(250%); }
`;

/*
 * 고른 파일을 올리기 전에 한 번 보여주는 자리. 이름과 크기를 확인하고 메모를
 * 붙인다. 고르자마자 올리면 잘못 고른 파일이 기록에 남는다 - 제출물은 지우지
 * 못하게 되어 있다.
 */
export const Stage = styled.div`
  position: relative;
  overflow: hidden;
  margin-top: 20px;
  padding: 16px 18px 14px;
  background: var(--sunken);
  ${squircle(20)}
  /* 단추가 있던 자리에서 올라온다. 고른 파일이 어디로 갔는지 놓치지 않게. */
  ${rise()}
`;

/*
 * 얼마나 올라갔는가. 올리기는 이 작업 공간에서 진행률을 보여주는 단 한 곳이다
 * (DESIGN.md 10). 큰 파일은 몇 분이 걸려서, 숫자가 없으면 멈춘 것과 구분되지 않는다.
 *
 * 면 아래 끝에 3px 줄 하나. 색을 쓰지 않고 잉크로만 채운다. 멈추면 옅어진다.
 * 작은 파일은 끝날 때까지 얼마나 갔는지 알 수 없어서 흐르는 줄로 "하는 중" 만 알린다.
 */
export const Bar = styled.div<{ $known: boolean; $stopped: boolean }>`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(128, 128, 128, 0.22);

  i {
    display: block;
    height: 100%;
    background: var(--ink);
    transform-origin: left;
    opacity: ${(p) => (p.$stopped ? 0.4 : 1)};
    ${(p) =>
      p.$known
        ? css`
            transform: scaleX(var(--sent, 0));
            /* 소식이 띄엄띄엄 와도 줄은 끊기지 않고 자란다. */
            transition:
              transform 260ms linear,
              opacity 200ms ${EASE};
          `
        : css`
            width: 40%;
            animation: ${slide} 1.1s linear infinite;
          `}
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      transition: none;
      ${(p) =>
        !p.$known &&
        css`
          width: 100%;
          animation: none;
          opacity: 0.4;
        `}
    }
  }
`;

/* 올라간 만큼을 적는 글. 백분율은 숫자 서체로 크게, 크기는 그 옆에 작게. */
export const Sent = styled.p`
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-2);

  b {
    ${posterLatin}
    font-variation-settings: "wdth" 80;
    font-weight: 700;
    font-size: 19px;
    line-height: 1;
    color: var(--ink);
    /* 숫자가 바뀔 때 옆의 글이 좌우로 떨리지 않게 같은 폭의 숫자를 쓴다. */
    font-variant-numeric: tabular-nums;
    min-width: 2.6ch;
  }
  span {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
`;

export const StageFile = styled.div`
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  align-items: start;
  column-gap: 8px;

  > svg {
    margin-top: 2px;
    color: var(--ink-2);
  }
  b {
    display: block;
    overflow-wrap: anywhere;
    line-height: 1.4;
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
`;

export const Note = styled.input`
  width: 100%;
  height: 46px;
  margin-top: 14px;
  padding: 0 14px;
  font: inherit;
  font-size: 15px;
  color: var(--ink);
  background: var(--sheet);
  border: 1px solid var(--line-strong);
  transition: border-color 120ms ${EASE};
  ${squircle(12)}

  &::placeholder {
    color: var(--ink-3);
  }
  &:focus {
    outline: none;
    border-color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--ink);
  }
  &:disabled {
    color: var(--ink-2);
  }

  ${NARROW} {
    height: 50px;
    /* 16px 아래면 iOS 가 입력할 때 화면을 확대한다. */
    font-size: 16px;
  }
`;

export const StageFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: 12px;

  > p {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
  }
  > div {
    display: flex;
    gap: 4px;
    margin-left: auto;
  }

  ${NARROW} {
    > div {
      width: 100%;
    }
    > div > * {
      flex: 1;
    }
  }
`;

export const Bad = styled.p`
  margin-top: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--danger);
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

export const Good = styled.p`
  margin-top: 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  ${rise()}
`;

/* ─── 이전 파일 ───────────────────────────────────────────────────────── */

export const More = styled.button<{ $open: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  margin: 14px 0 0 -8px;
  padding: 0 10px 0 8px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-2);

  svg {
    transition: transform 180ms ${EASE};
    transform: rotate(${(p) => (p.$open ? 90 : 0)}deg);
  }
  @media (hover: hover) {
    &:hover {
      background: rgba(128, 128, 128, 0.14);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }

  ${NARROW} {
    height: 48px;
  }
`;

export const Old = styled.div`
  margin-top: 6px;
  border-bottom: 1px solid var(--line);
  ${fade()}
`;

/* ─── 운영진이 보는 표 ────────────────────────────────────────────────── */

/* 팀 구역 아래에 올 때만 위를 띄운다. 표가 화면의 첫 내용이면 머리 바로 아래에 붙는다. */
export const Block = styled.section<{ $first: boolean }>`
  margin-top: ${(p) => (p.$first ? 0 : 44)}px;

  ${WIDE} {
    margin-top: ${(p) => (p.$first ? 0 : 60)}px;
  }
`;

export const BlockHead = styled.h2`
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

/* 팀이 줄, 제출물이 칸이다. 칸 수는 --n 으로 받는다(제출물이 늘 수 있다). */
const boardGrid = css`
  ${WIDE} {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) repeat(var(--n), minmax(0, 1fr));
    column-gap: 18px;
    align-items: center;
  }
`;

export const BoardHead = styled.div`
  ${boardGrid}
  min-height: 42px;
  border-bottom: 1px solid var(--line);
  font-size: 13.5px;
  color: var(--ink-3);

  /* 좁은 화면에서는 칸마다 이름표가 붙으므로 머리줄이 필요 없다. */
  ${NARROW} {
    display: none;
  }
`;

export const BoardRows = styled.div`
  ${stagger(40, 80)}
`;

export const BoardRow = styled.div`
  ${boardGrid}
  border-bottom: 1px solid var(--line);

  ${WIDE} {
    min-height: 64px;
    padding: 10px 0;
  }
  ${NARROW} {
    padding: 16px 0 10px;
  }
`;

export const BoardTeam = styled.div`
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;

  i {
    ${posterLatin}
    font-style: normal;
    font-variation-settings: "wdth" 75;
    font-size: 23px;
    line-height: 1;
    flex: none;
    width: 22px;
  }
  b {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  b.plain {
    font-weight: 500;
    color: var(--ink-2);
  }

  ${NARROW} {
    margin-bottom: 6px;
  }
`;

export const Cell = styled.div`
  min-width: 0;
  font-size: 14.5px;

  /* 칸의 이름표. 넓은 화면에서는 머리줄이 대신한다. */
  > span {
    display: none;
    font-size: 14px;
    color: var(--ink-3);
  }
  > div {
    min-width: 0;
  }
  button {
    display: block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 650;
    letter-spacing: -0.015em;
    text-align: left;
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 4px;
  }
  button:disabled {
    opacity: 0.55;
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
  em {
    font-style: normal;
    color: var(--ink-3);
  }

  ${NARROW} {
    display: grid;
    grid-template-columns: 92px minmax(0, 1fr);
    align-items: center;
    column-gap: 10px;
    min-height: 48px;

    > span {
      display: block;
    }
    button {
      /* 누르는 높이를 확보한다. 글자 줄만으로는 손가락에 작다. */
      min-height: 48px;
      padding: 12px 0;
    }
    small {
      margin-top: -8px;
      padding-bottom: 8px;
    }
  }
`;

/*
 * 팀 로고 칸: 세 가지 형태의 이름이 한 줄에 선다. 낸 것은 눌러서 받는 밑줄 글자,
 * 아직인 것은 옅은 글자다. 칸을 셋으로 쪼개지 않아 표의 칸 수가 늘지 않는다.
 */
export const Kinds = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0 12px;

  em {
    font-style: normal;
    color: var(--ink-3);
  }
  button {
    ${press}
  }

  ${NARROW} {
    em {
      display: inline-flex;
      align-items: center;
      min-height: 48px;
    }
  }
`;
