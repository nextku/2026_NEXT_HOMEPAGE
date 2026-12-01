import styled, { css, keyframes } from "styled-components";

import { EASE, NARROW, WIDE, poster, posterLatin, squircle } from "styles/demoday/base";
import { DUR, fade, press, rise, stagger } from "styles/demoday/motion";

/*
 * 학회원 공간(게시판 · 내 정보 · 운영)이 함께 쓰는 조판.
 *
 * 값은 docs/demoday/DESIGN.md 를 따른다. 데모데이 작업 공간과 같은 바닥, 같은
 * 서체, 같은 버튼을 쓰므로 탭을 옮겨도 다른 사이트로 넘어간 느낌이 나지 않는다.
 * 면은 세우지 않고 가는 줄과 여백으로만 나눈다.
 */

/*
 * 초점을 받아도 알약은 알약이다.
 *
 * 공개 사이트의 전역 규칙(styles/GlobalStyle)이 초점을 받은 모든 단추와 칸의
 * 모서리를 2px 로 바꾼다. 작업 공간 안에서도 그 규칙이 들어서, 자판으로 옮겨 다니면
 * 알약 단추가 네모가 되고, 글을 적는 칸은 누르는 순간 네모가 됐다. 전역 규칙은
 * 이 파일의 것이 아니라서, 여기 단추와 칸에서 모서리를 한 번 더 적어 이긴다.
 */
export const keepPill = css`
  &:focus-visible {
    border-radius: 999px;
  }
`;

/* ─── 자리 ────────────────────────────────────────────────────────────── */

/** 본문 단. 글을 읽고 쓰는 화면은 760, 표가 많은 운영 화면은 조금 넓게. */
export const Page = styled.div<{ $wide?: boolean }>`
  width: 100%;
  max-width: ${(p) => (p.$wide ? 960 : 760)}px;
  margin: 0 auto;
  padding: 18px 22px 0;

  ${WIDE} {
    /* 위쪽은 떠 있는 내비게이션이 지나가는 자리다. */
    padding: 108px 24px 0;
  }
`;

/*
 * 옆 단이 있는 화면(게시판, 운영).
 *
 * 넓은 화면에서 본문 한 단만 가운데 두면 양옆이 비고, 판이나 도구를 고르는 줄이
 * 제목과 목록 사이에 끼어 목록을 아래로 민다. 고르는 것은 왼쪽 단으로 빼고
 * 본문은 목록으로 바로 시작한다. 옆 단은 본문보다 조용해야 한다 - 글자뿐이고,
 * 지금 고른 것만 눌린 면이 된다.
 *
 * 1040px 아래에서는 옆 단이 설 자리가 없다. 그때는 가로로 넘기는 알약 줄이
 * 같은 일을 한다(Chips). 줄인 데스크톱이 아니라 따로 정한 배치다.
 */
export const RAIL = "@media (min-width: 1040px)";
export const NO_RAIL = "@media (max-width: 1039.98px)";

export const Frame = styled.div<{ $wide?: boolean }>`
  width: 100%;
  max-width: ${(p) => (p.$wide ? 960 : 760)}px;
  margin: 0 auto;
  padding: 18px 22px 0;

  ${WIDE} {
    padding: 108px 24px 0;
  }
  ${RAIL} {
    max-width: ${(p) => (p.$wide ? 1160 : 1060)}px;
  }
`;

/** 머리 아래: 옆 단과 본문. 둘의 윗선이 같은 줄에서 시작한다. */
export const Split = styled.div`
  ${RAIL} {
    display: grid;
    grid-template-columns: 188px minmax(0, 1fr);
    column-gap: 52px;
    align-items: start;
  }
`;

/*
 * 옆 단이 설 때는 머리 아래의 줄이 옆 단과 본문을 함께 가로지른다. 본문만의
 * 윗줄을 따로 그으면 옆 단이 줄 밖에 떠 있는 것처럼 보인다.
 */
export const Shelf = styled.div`
  ${RAIL} {
    border-top: 1px solid var(--line-strong);
  }
`;

export const Rail = styled.nav`
  display: none;

  ${RAIL} {
    position: sticky;
    top: 104px;
    display: grid;
    gap: 2px;
    padding-top: 14px;
  }
`;

/* 옆 단의 한 줄. 지금 고른 것은 눌린 면 위의 굵은 잉크, 나머지는 보조 글자다. */
export const RailItem = styled.button<{ $on: boolean; $lead?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 38px;
  margin-left: -12px;
  padding: 0 12px;
  border-radius: 999px;
  text-align: left;
  font-size: ${(p) => (p.$lead ? 15.5 : 14.5)}px;
  font-weight: ${(p) => (p.$on || p.$lead ? 700 : 500)};
  color: ${(p) => (p.$on || p.$lead ? "var(--ink)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--sunken)" : "transparent")};
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE},
    color ${DUR.hover}ms ${EASE};

  small {
    ${posterLatin}
    font-variation-settings: "wdth" 78;
    font-size: 14px;
    font-weight: 700;
    color: ${(p) => (p.$on || p.$lead ? "var(--ink)" : "var(--ink-3)")};
    font-variant-numeric: tabular-nums;
  }
  @media (hover: hover) {
    &:hover {
      color: var(--ink);
      background: ${(p) => (p.$on ? "var(--sunken)" : "rgba(128, 128, 128, 0.1)")};
    }
  }
  &:active {
    transform: scale(0.97);
  }
  ${keepPill}
`;

/* 옆 단 안의 묶음 사이. 줄을 긋지 않고 띄우기만 한다. */
export const RailGap = styled.span`
  display: block;
  height: 14px;
`;

/** 신청서, 대기 안내처럼 한 가지만 말하는 화면. */
export const Narrow = styled.div`
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  padding: 26px 22px 0;

  ${WIDE} {
    padding: 132px 24px 0;
  }
`;

/*
 * 화면의 머리. 제목 하나, 그 옆에 주된 행동 하나, 아래에 설명 한 줄.
 *
 * 좁은 화면에서도 제목과 단추가 한 줄에 선다. 단추가 제목 아래로 떨어지면
 * 목록이 그만큼 밀려 첫 화면에 글이 하나밖에 보이지 않았다.
 */
export const Head = styled.header`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px 20px;
  margin-top: 14px;
  padding-bottom: 22px;

  ${WIDE} {
    margin-top: 22px;
    padding-bottom: 30px;
  }

  /* 설명은 제목과 단추 아래의 온 줄을 쓴다. */
  > p {
    grid-column: 1 / -1;
    margin-top: 0;
  }
`;

/* 제목 위의 작은 이름. 지금 어느 곳의 화면인지. */
export const Over = styled.p`
  grid-column: 1 / -1;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink-2);
`;

export const Title = styled.h1`
  ${poster}
  font-size: 34px;
  line-height: 1.16;
  letter-spacing: -0.04em;
  word-break: keep-all;

  ${WIDE} {
    font-size: 48px;
  }

  /* 제목 안의 숫자(기다리는 사람 수). 숫자는 Archivo 다(DESIGN.md 6). */
  em {
    ${posterLatin}
    font-style: normal;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
  }
`;

export const Lead = styled.p`
  margin-top: 10px;
  max-width: 560px;
  font-size: 15px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: keep-all;
`;

/** 구역의 머리. 아래에 줄이 하나 선다. */
export const SectionHead = styled.h2`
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

/* ─── 버튼 ────────────────────────────────────────────────────────────── */

/*
 * 좁은 화면에서 손가락이 닿는 높이는 48px 이다(DESIGN.md 11). 보이는 알약은 44px 로
 * 두고 위아래로 보이지 않는 면을 2px 씩 덧댄다. 알약을 48px 로 키우면 한 줄에
 * 둘셋이 놓이는 자리(줄 끝의 승인·거절)가 글보다 무거워진다.
 */
export const reach = css`
  ${NARROW} {
    position: relative;
    &::after {
      content: "";
      position: absolute;
      inset: -2px 0;
    }
  }
`;

const pill = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 46px;
  padding: 0 22px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  transition:
    transform ${DUR.press}ms ${EASE},
    opacity ${DUR.hover}ms ${EASE},
    filter ${DUR.hover}ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.4;
  }

  ${NARROW} {
    height: 48px;
  }
  ${keepPill}
`;

/** 화면의 주된 행동 하나. 주황은 여기에만 쓴다. */
export const Go = styled.button<{ $block?: boolean }>`
  ${pill}
  background: var(--field);
  color: var(--on-field);
  ${(p) => p.$block && "width: 100%;"}

  /* 주된 단추는 올리면 살짝 밝아진다(DESIGN.md 10). */
  @media (hover: hover) {
    &:hover:not(:disabled) {
      filter: brightness(1.06);
    }
  }
`;

/** 확정하는 행동(승인, 저장). 주황 다음으로 무겁다. */
export const Ink = styled.button`
  ${pill}
  background: var(--ink);
  color: var(--paper);
`;

export const Plain = styled.button`
  ${pill}
  padding: 0 18px;
  background: var(--sunken);
  color: var(--ink);

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: rgba(128, 128, 128, 0.26);
    }
  }
`;

/** 되돌릴 수 없는 일. 글자색으로만 말한다. */
export const Danger = styled.button`
  ${pill}
  padding: 0 18px;
  background: var(--sunken);
  color: var(--danger);
`;

/** 줄 안에 놓이는 작은 버튼. */
export const Small = styled.button<{ $ink?: boolean; $danger?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 650;
  white-space: nowrap;
  color: ${(p) => (p.$ink ? "var(--paper)" : p.$danger ? "var(--danger)" : "var(--ink)")};
  background: ${(p) => (p.$ink ? "var(--ink)" : "var(--sunken)")};
  transition:
    transform ${DUR.press}ms ${EASE},
    opacity ${DUR.hover}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.4;
  }
  @media (hover: hover) {
    &:hover:not(:disabled) {
      ${(p) => !p.$ink && "background: rgba(128, 128, 128, 0.26);"}
    }
  }

  ${NARROW} {
    height: 44px;
    padding: 0 16px;
  }
  ${reach}
  ${keepPill}
`;

/** 글자뿐인 버튼. 뒤로 가기, 답글, 취소. */
export const Quiet = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  margin-left: -4px;
  padding: 0 10px 0 6px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE},
    color ${DUR.hover}ms ${EASE};

  /* 뒤로 가는 화살표는 올리면 가는 쪽으로 조금 움직인다. */
  svg {
    transition: transform ${DUR.hover}ms ${EASE};
  }
  @media (hover: hover) {
    &:hover {
      background: var(--sunken);
      color: var(--ink);
    }
    &:hover svg:first-child {
      transform: translateX(-2px);
    }
  }
  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 44px;
  }
  ${reach}
  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
  ${keepPill}
`;

export const Actions = styled.div<{ $end?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: ${(p) => (p.$end ? "flex-end" : "flex-start")};
  gap: 8px;
`;

/* ─── 칸 ──────────────────────────────────────────────────────────────── */

export const Field = styled.label`
  display: grid;
  gap: 8px;
  min-width: 0;

  > span {
    font-size: 14px;
    font-weight: 650;
  }
  > small {
    font-size: 13px;
    line-height: 1.55;
    color: var(--ink-3);
  }
`;

/** label 로 감쌀 수 없는 칸(안에 버튼이 여럿인 것)의 이름표. */
export const FieldBox = styled.div`
  display: grid;
  gap: 8px;
  min-width: 0;

  > span {
    font-size: 14px;
    font-weight: 650;
  }
  > small {
    font-size: 13px;
    line-height: 1.55;
    color: var(--ink-3);
  }
`;

export const input = css`
  width: 100%;
  min-width: 0;
  height: 48px;
  padding: 0 14px;
  border: 1px solid var(--line-strong);
  background: var(--sheet);
  color: var(--ink);
  font: inherit;
  font-size: 15.5px;
  transition: border-color 120ms ${EASE};
  ${squircle(12)}

  &::placeholder {
    color: var(--ink-3);
  }
  /*
     &&& 로 특이도를 올린다. 작업 공간의 공통 초점 규칙(.dd :where(...):focus-visible)
     이 한 겹만 쓴 규칙을 이겨서, 테두리 강조와 바깥 고리가 두 겹으로 보인다.
     글을 적는 칸은 테두리가 굵어지는 것으로 초점을 알린다.
  */
  &&&:focus,
  &&&:focus-visible {
    outline: none;
    border-color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--ink);
    /* 전역 초점 규칙이 모서리를 2px 로 바꾼다. 칸의 모서리를 여기서 다시 적는다. */
    ${squircle(12)}
  }
  &:disabled {
    color: var(--ink-3);
    background: var(--sunken);
    border-color: var(--line);
  }
`;

export const Input = styled.input<{ $bad?: boolean }>`
  ${input}
  ${(p) =>
    p.$bad &&
    css`
      border-color: var(--danger);
    `}
`;

export const Textarea = styled.textarea`
  ${input}
  height: auto;
  min-height: 132px;
  padding: 12px 14px;
  line-height: 1.65;
  /* 브라우저가 그리는 크기 조절 손잡이를 두지 않는다. 넘치면 안에서 넘긴다. */
  resize: none;
`;

export const FieldRow = styled.div`
  display: grid;
  gap: 18px;

  ${WIDE} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Form = styled.form`
  display: grid;
  gap: 20px;
`;

/* ─── 알림 · 빈 자리 ──────────────────────────────────────────────────── */

export const Notice = styled.p<{ $bad?: boolean }>`
  padding: 13px 16px;
  background: var(--sunken);
  color: ${(p) => (p.$bad ? "var(--danger)" : "var(--ink-2)")};
  font-size: 14.5px;
  line-height: 1.6;
  word-break: keep-all;
  ${squircle(14)}
`;

export const Empty = styled.p`
  padding: 44px 0;
  font-size: 15.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

/* ─── 고르는 알약 ─────────────────────────────────────────────────────── */

/* 판 고르기, 탭, 기간처럼 여럿 가운데 하나. 고른 것은 잉크 면이 된다. */
export const Chips = styled.div<{ $rail?: boolean }>`
  display: flex;
  gap: 6px;
  /* 위아래 2px 는 알약의 닿는 면(reach)이 잘리지 않게 두는 자리다. */
  margin: -2px -22px;
  padding: 2px 22px;
  overflow-x: auto;
  scrollbar-width: none;

  ${WIDE} {
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    overflow: visible;
  }

  /* 옆 단이 서는 폭에서는 옆 단이 이 줄의 일을 한다. */
  ${(p) =>
    p.$rail &&
    css`
      ${RAIL} {
        display: none;
      }
    `}
`;

export const Chip = styled.button<{ $on: boolean }>`
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: ${(p) => (p.$on ? 700 : 550)};
  white-space: nowrap;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE},
    color ${DUR.hover}ms ${EASE};

  small {
    font-family: var(--f-poster-latin);
    font-variation-settings: "wdth" 78;
    font-size: 14px;
    font-weight: 700;
    opacity: ${(p) => (p.$on ? 0.72 : 0.9)};
  }
  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 44px;
  }
  ${reach}
  ${keepPill}
`;

/* ─── 읽는 중 ─────────────────────────────────────────────────────────── */

const sweep = keyframes`
  from { background-position: 120% 0; }
  to   { background-position: -120% 0; }
`;

/** 글줄 모양의 자리 표시. 스피너를 쓰지 않는다. */
export const Line = styled.div<{ $w?: string; $h?: number }>`
  width: ${(p) => p.$w ?? "100%"};
  height: ${(p) => p.$h ?? 14}px;
  border-radius: 6px;
  background: linear-gradient(
      90deg,
      rgba(128, 128, 128, 0.16) 0%,
      rgba(128, 128, 128, 0.07) 50%,
      rgba(128, 128, 128, 0.16) 100%
    )
    0 0 / 220% 100%;
  animation: ${sweep} 1.4s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* ─── 잉크 면 ─────────────────────────────────────────────────────────── */

/* 한 화면에 한 번. 지금 이 사람이 처한 상태 하나를 크게 말할 때 쓴다. */
export const InkField = styled.section`
  display: grid;
  gap: 30px;
  padding: 28px 24px 22px;
  background: var(--ink);
  color: var(--paper);
  ${squircle(30)}

  ${WIDE} {
    padding: 34px 34px 26px;
  }

  h2 {
    ${poster}
    font-size: 30px;
    line-height: 1.2;
    letter-spacing: -0.04em;
    word-break: keep-all;

    ${WIDE} {
      font-size: 36px;
    }
  }
  p {
    margin-top: 12px;
    font-size: 15px;
    line-height: 1.65;
    opacity: 0.82;
    word-break: keep-all;
  }
`;

/* 잉크 면 위의 이름-값 줄. 낸 신청서를 그대로 되읽어 준다. */
export const InkFacts = styled.dl`
  border-top: 1px solid rgba(128, 128, 128, 0.42);

  > div {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    align-items: baseline;
    gap: 10px;
    padding: 12px 0;
    border-bottom: 1px solid rgba(128, 128, 128, 0.28);
    font-size: 15px;
  }
  > div:last-child {
    border-bottom: 0;
    padding-bottom: 4px;
  }
  dt {
    font-size: 13.5px;
    opacity: 0.62;
  }
  dd {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
`;

/** 페이지 끝. 아래 탭 바와 떠 있는 막대가 마지막 줄을 가리지 않게 비운다. */
export const End = styled.div`
  height: 120px;

  ${NARROW} {
    height: 132px;
  }
`;

/* ─── 나타남 ──────────────────────────────────────────────────────────── */

/*
 * 화면이 열릴 때 한 번만 차례로 올라오는 목록(DESIGN.md 10).
 *
 * data-enter 가 붙어 있는 동안에만 움직인다. 붙이는 쪽은 처음 그린 뒤에 뗀다
 * (components/members/useEnter). 판을 바꾸거나 다시 받아 그릴 때는 움직이지
 * 않는다 - 같은 목록이 고를 때마다 다시 올라오면 읽던 눈이 따라가야 한다.
 */
export const enter = css`
  &[data-enter] {
    ${stagger()}
  }
`;

/** 새로 생긴 덩어리(펼친 칸, 방금 단 댓글). 아래에서 조금 올라온다. */
export const Rise = styled.div`
  ${rise()}
`;

/** 자리는 그대로 두고 옅은 데서 나타난다. 탭의 내용, 바뀐 안내 문구. */
export const Fade = styled.div`
  ${fade()}
`;

/* 자리 표시와 내용을 겹쳐 넘긴다(components/members/Swap). */
export const SwapWrap = styled.div`
  position: relative;
`;

/* 150ms 안에 내용이 오면 자리 표시는 끝내 보이지 않는다(DESIGN.md 10 읽는 중). */
export const SwapHold = styled.div`
  ${fade(150)}
`;

/* 내용 위에 겹쳐 남아 옅어지는 자리 표시. 누르는 것을 가로막지 않는다. */
export const SwapGhost = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: 1;
  transition: opacity ${DUR.pop}ms ${EASE};

  &[data-out] {
    opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

export const SwapBody = styled.div`
  ${fade()}
`;

/* ─── 순서 ────────────────────────────────────────────────────────────── */

/*
 * 가입에서 승인까지의 걸음. 지금 어디에 있고 무엇이 남았는지를 글자로만 말한다.
 * 끝낸 걸음은 보조 글자, 지금 걸음은 굵은 잉크, 남은 걸음은 옅은 글자다.
 * 점이나 색 원을 쓰지 않는다(DESIGN.md 13).
 */
export const Steps = styled.ol`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  list-style: none;
  font-size: 14px;
  line-height: 1.5;
`;

export const Step = styled.li<{ $state: "done" | "now" | "next" }>`
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-weight: ${(p) => (p.$state === "now" ? 700 : 500)};
  color: ${(p) =>
    p.$state === "now" ? "inherit" : p.$state === "done" ? "var(--ink-2)" : "var(--ink-3)"};

  i {
    ${posterLatin}
    font-variation-settings: "wdth" 78;
    font-style: normal;
    font-size: 14px;
  }
  svg {
    align-self: center;
  }
`;

/* 저장한 뒤 단추 옆에 뜨는 한마디. 점이나 토스트 없이 글자로(DESIGN.md 10). */
export const Said = styled.span<{ $bad?: boolean }>`
  font-size: 14px;
  line-height: 1.5;
  color: ${(p) => (p.$bad ? "var(--danger)" : "var(--ink-2)")};
  font-variant-numeric: tabular-nums;
  ${fade()}
`;

/** 글 속의 링크. 밑줄은 올렸을 때만 선다. */
export const TextLink = styled.a`
  font-weight: 600;
  color: var(--ink);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  transition: text-decoration-color ${DUR.hover}ms ${EASE};

  @media (hover: hover) {
    &:hover {
      text-decoration-color: currentColor;
    }
  }
`;

export { press };
