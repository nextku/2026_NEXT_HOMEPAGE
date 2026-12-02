import styled, { css, keyframes } from "styled-components";

import { EASE, EASE_SHEET, NARROW, WIDE, float, poster, posterLatin, squircle } from "./base";
import { DUR, press, rise, rowHover, stagger } from "./motion";

/*
 * 팀 화면의 조판.
 *
 * 여섯 팀은 카드 격자가 아니라 줄이다(DESIGN.md 13). 한 줄에 로고(없으면 번호),
 * 이름과 소개, 팀원, 이번 회차의 상태가 놓이고 줄 사이는 가는 선 하나다.
 * 팀 소개 화면도 면 없이 머리 - 팀원 - 트래커 순서로 내려간다.
 */

/* ─── 로고 ────────────────────────────────────────────────────────────── */

/*
 * 로고 타일. 그림의 모양은 components/demoday/teams/Logo.tsx 가 재서 알려준다.
 *
 *   가득(full)  제 바탕이 있는 그림은 타일을 끝까지 채운다. 흰 면도 들여쓰기도 없다.
 *               길쭉한 그림은 잘리지 않게 안에 맞추고, 남는 자리는 그림의 가장자리 색이다.
 *   오림(cut)   배경이 투명한 그림은 흰 타일 위에 조금 들여 놓는다. 다크 모드에서도
 *               흰색이다 - 투명한 검정 로고는 어두운 면에서 사라진다.
 *
 * 모양을 알기 전에는 그리지 않는다. 그렸다가 모양이 바뀌면 로고가 한 번 움찔한다.
 */
export const Tile = styled.span<{ $size: number }>`
  flex: none;
  display: grid;
  place-items: center;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  overflow: hidden;
  ${(p) => squircle(Math.round(p.$size * 0.22))}

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  &:not([data-shape]) img {
    visibility: hidden;
  }

  &[data-shape="full"] {
    background: var(--ground, transparent);
  }
  &[data-shape="full"][data-fit="cover"] img {
    object-fit: cover;
  }

  &[data-shape="cut"] {
    background: #ffffff;
  }
  &[data-shape="cut"] img {
    /* 타일 가장자리에 붙지 않게 조금 들인다. */
    padding: 12%;
  }
`;

/* 로고가 없는 팀은 번호로 부른다. 타일 없이 숫자만 둔다. */
export const Numeral = styled.span<{ $size: number }>`
  ${posterLatin}
  flex: none;
  display: block;
  width: ${(p) => p.$size}px;
  font-variation-settings: "wdth" 75;
  font-size: ${(p) => Math.round(p.$size * 0.66)}px;
  line-height: ${(p) => p.$size}px;
  color: var(--ink);
`;

/* ─── 목록 ────────────────────────────────────────────────────────────── */

/* 목록 머리. 오른쪽 글자가 상태 칸이 무엇의 상태인지 알려준다. */
export const ListHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;

  span:last-child {
    font-size: 14px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

/* 줄들이 위에서부터 차례로 올라온다. 처음 그릴 때 한 번이다. */
export const Rows = styled.div`
  ${stagger(42)}
`;

/*
 * 팀 한 줄. 이 목록은 "누가 무엇을 만드는가" 만 말한다 - 트래커를 냈는지는
 * 트래커 화면의 일이라 여기 두지 않는다. 오른쪽 끝에는 화살표만 있고, 올리면 나온다.
 */
export const Row = styled.a<{ $mine?: boolean }>`
  display: grid;
  grid-template-columns: ${(p) => (p.$mine ? 84 : 68)}px minmax(0, 1fr) 24px;
  grid-template-areas:
    "logo name go"
    "logo rest go";
  align-items: center;
  column-gap: 4px;
  padding: ${(p) => (p.$mine ? "22px 0 24px" : "18px 0")};
  border-bottom: 1px solid var(--line);
  ${rowHover}

  &:active {
    opacity: 0.72;
  }

  ${NARROW} {
    grid-template-columns: ${(p) => (p.$mine ? 70 : 58)}px minmax(0, 1fr);
    grid-template-areas:
      "logo name"
      "logo rest";
    align-items: start;
    padding: 16px 0;
  }
`;

export const RowGo = styled.span`
  grid-area: go;
  display: grid;
  place-items: center;
  color: var(--ink-2);

  ${NARROW} {
    display: none;
  }
`;

/* 목록 사이의 작은 머리. 내 팀과 나머지를 가른다. */
export const GroupHead = styled.h2`
  margin-top: 40px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;

  &:first-of-type {
    margin-top: 0;
  }
  span {
    margin-left: 8px;
    font-size: 14px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

export const RowLogo = styled.span`
  grid-area: logo;
  align-self: center;

  ${NARROW} {
    align-self: start;
  }
`;

export const RowName = styled.span<{ $mine?: boolean }>`
  grid-area: name;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  color: var(--ink-2);

  b {
    margin-right: 8px;
    font-size: ${(p) => (p.$mine ? 21 : 17)}px;
    font-weight: 750;
    letter-spacing: -0.025em;
    color: var(--ink);
  }

  /* 좁은 화면에서는 서비스 이름이 팀 이름 아래로 내려온다. 한 줄에 두면 둘 다 잘린다. */
  ${NARROW} {
    white-space: normal;
    line-height: 1.4;

    b {
      display: block;
      margin-right: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
`;

export const RowRest = styled.span`
  grid-area: rest;
  min-width: 0;
  display: grid;
  gap: 2px;
  margin-top: 3px;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  > span:first-child {
    font-size: 14.5px;
    color: var(--ink-2);
  }
  > span:last-child {
    font-size: 13.5px;
    color: var(--ink-3);
  }
  /* 아직 정하지 않은 것. 자기 팀 줄에만 나온다. */
  > span[data-missing] {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
  }

  ${NARROW} {
    > span {
      white-space: normal;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
  }
`;

/* ─── 팀 소개 ─────────────────────────────────────────────────────────── */

export const Hero = styled.header`
  display: grid;
  gap: 20px;
  margin-top: 14px;
  padding-bottom: 30px;

  ${WIDE} {
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 28px;
    align-items: start;
    margin-top: 22px;
    padding-bottom: 44px;
  }
`;

/* 로고가 없을 때는 왼쪽 칸을 두지 않는다. */
export const HeroText = styled.div<{ $solo: boolean }>`
  min-width: 0;

  ${WIDE} {
    ${(p) =>
      p.$solo &&
      css`
        grid-column: 1 / -1;
      `}
  }

  h1 {
    /* 팀 이름은 팀이 정한다. 길면 줄을 바꾸고, 띄어쓰기 없는 긴 이름은 글자에서 꺾는다. */
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
`;

export const Service = styled.p`
  margin-top: 14px;
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.45;
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

export const Tagline = styled.p`
  margin-top: 6px;
  font-size: 15.5px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

export const Unset = styled.p`
  margin-top: 14px;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 18px;
`;

const pillSmall = css`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  height: 38px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--sunken);
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }

  /* 손가락으로 누르는 것은 48px 이상(DESIGN.md 11). */
  ${NARROW} {
    height: 48px;
    padding: 0 16px;
  }
`;

export const LinkPill = styled.a`
  ${pillSmall}

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  svg {
    flex: none;
  }
`;

export const EditButton = styled.button`
  ${pillSmall}
  margin-top: 20px;
`;

/* 운영진이 남의 팀을 고칠 때 버튼 옆에 붙는 한 줄. 누르기 전에 알아야 한다. */
export const EditNote = styled.p`
  margin-top: 10px;
  max-width: 46ch;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--ink-3);
  word-break: keep-all;
`;

/* 솔루션 한 줄 소개 위의 작은 이름표. 무엇을 적은 줄인지 처음 보는 사람도 안다. */
export const PitchLabel = styled.p`
  margin-top: 18px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-3);

  + p {
    margin-top: 4px;
  }
`;

/* 비어 있는 것을 채우러 가는 단추들. */
export const Fill = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 16px;
  ${stagger(40, 80)}
`;

export const FillButton = styled.button`
  ${pillSmall}
  ${press}
  padding-left: 12px;

  svg {
    flex: none;
    color: var(--ink-2);
  }
`;

export const Block = styled.section`
  margin-top: 44px;

  ${WIDE} {
    margin-top: 56px;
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

/* 팀원 한 줄. */
export const Person = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  border-bottom: 1px solid var(--line);
  font-size: 15px;

  b {
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  small {
    margin-left: 8px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
  > span:last-child {
    font-size: 14px;
    color: var(--ink-3);
    white-space: nowrap;
  }
`;

/* 회차 한 줄. 날짜가 기준선이 된다. */
const roundRow = css`
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 6px;
  min-height: 58px;
  border-bottom: 1px solid var(--line);
  font-size: 15px;

  ${NARROW} {
    grid-template-columns: 68px minmax(0, 1fr) auto;
    min-height: 56px;
  }
`;

export const RoundLink = styled.a`
  ${roundRow}
  ${rowHover}

  &:active {
    opacity: 0.72;
  }
`;

/* 줄 끝의 상태와 화살표. 화살표는 올렸을 때만 나온다(누를 수 있는 줄이라는 뜻). */
export const RoundEnd = styled.span`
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

/* 아직 열리지 않은 회차들을 한 줄로 줄인 것. 갈 수 있는 곳이 아니라 일정이다. */
export const RoundLater = styled.p`
  padding: 16px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
`;

export const List = styled.div`
  ${stagger(40)}
`;

export const RoundStill = styled.div`
  ${roundRow}
`;

export const RoundDate = styled.span`
  ${posterLatin}
  font-variation-settings: "wdth" 75;
  font-weight: 700;
  font-size: 21px;
  line-height: 1;
`;

export const RoundName = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  b {
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  small {
    margin-left: 8px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
  em {
    margin-left: 8px;
    font-style: normal;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--stamp);
  }
`;

/* ─── 고치기 ──────────────────────────────────────────────────────────── */

export const Form = styled.form<{ $inSheet?: boolean }>`
  margin-top: ${(p) => (p.$inSheet ? 0 : 14)}px;
  /* 아래의 팀원 목록과 붙어 보이지 않게 머리와 같은 만큼 띄운다. */
  padding-bottom: ${(p) => (p.$inSheet ? 0 : 36)}px;
  ${(p) => !p.$inSheet && rise()}

  ${WIDE} {
    margin-top: ${(p) => (p.$inSheet ? 0 : 22)}px;
    padding-bottom: ${(p) => (p.$inSheet ? 0 : 48)}px;
  }
`;

export const StaffNote = styled.p`
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-2);
  word-break: keep-all;
`;

export const FieldHint = styled.p`
  margin-top: 7px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink-3);
  word-break: keep-all;
`;

export const FormTitle = styled.h1`
  font-family: var(--f-poster);
  font-weight: 800;
  font-size: 28px;
  line-height: 1.2;
  letter-spacing: -0.04em;

  ${WIDE} {
    font-size: 34px;
  }
`;

export const LogoEdit = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 18px;
  margin-top: 26px;

  p {
    margin-top: 10px;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--ink-3);
  }
`;

/* 로고를 아직 올리지 않은 자리. 눌린 면에 아이콘 하나. */
export const LogoEmpty = styled.span<{ $size: number }>`
  flex: none;
  display: grid;
  place-items: center;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  background: var(--sunken);
  color: var(--ink-3);
  ${(p) => squircle(Math.round(p.$size * 0.22))}
`;

export const LogoButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const SmallButton = styled.button`
  ${pillSmall}

  &:disabled {
    opacity: 0.5;
  }
`;

export const Field = styled.div`
  margin-top: 22px;

  > label,
  > p:first-child {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
    font-size: 14px;
    font-weight: 650;
  }
  > label span,
  > p:first-child span {
    font-size: 13px;
    font-weight: 450;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
`;

export const Input = styled.input<{ $bad?: boolean }>`
  width: 100%;
  min-width: 0;
  height: 48px;
  padding: 0 14px;
  font: inherit;
  font-size: 15px;
  color: var(--ink);
  background: transparent;
  border: 1px solid ${(p) => (p.$bad ? "var(--danger)" : "var(--line-strong)")};
  transition: border-color 120ms ${EASE};
  ${squircle(12)}

  &::placeholder {
    color: var(--ink-3);
  }
  /*
     바깥 테두리 대신 안쪽 선을 굵게 한다. 줄지어 선 칸에서는 바깥 테두리가 옆 칸을 덮는다.
     &&& 로 특이도를 올린다 - 작업 공간의 공통 초점 규칙과 같은 무게면 바깥 고리가
     함께 그려져 두 겹으로 보인다.
  */
  &&&:focus,
  &&&:focus-visible {
    outline: none;
    border-color: ${(p) => (p.$bad ? "var(--danger)" : "var(--ink)")};
    box-shadow: inset 0 0 0 1px ${(p) => (p.$bad ? "var(--danger)" : "var(--ink)")};
  }
`;

export const FieldBad = styled.p`
  margin-top: 7px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--danger);
`;

/* 링크 한 줄: 이름, 주소, 지우기. 좁은 화면에서는 이름과 주소를 위아래로 쌓는다. */
export const LinkRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.6fr) 48px;
  gap: 8px;
  margin-bottom: 8px;

  ${NARROW} {
    grid-template-columns: minmax(0, 1fr) 48px;

    > input:nth-of-type(2) {
      grid-column: 1;
      grid-row: 2;
    }
    > button {
      grid-column: 2;
      grid-row: 1 / span 2;
      align-self: center;
    }
  }
`;

export const IconButton = styled.button`
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  color: var(--ink-2);
  transition: background-color 120ms ${EASE}, transform 120ms ${EASE};

  &:active {
    transform: scale(0.94);
  }
  @media (hover: hover) {
    &:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }
`;

export const FormFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 30px;
  padding-top: 18px;
  border-top: 1px solid var(--line);

  > p {
    min-width: 0;
    flex: 1 1 200px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--ink-3);
  }
  > p[role="alert"] {
    color: var(--danger);
  }
  > div {
    display: flex;
    gap: 8px;
  }

  ${NARROW} {
    > div {
      flex: 1 1 100%;
    }
    > div > * {
      flex: 1;
    }
  }
`;

/* ─── 그 자리에서 여는 고치기 창 ──────────────────────────────────────── */

const scrimIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const panelIn = keyframes`
  from { opacity: 0; transform: translateY(14px) scale(0.985); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
`;

const sheetIn = keyframes`
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
`;

export const SheetScrim = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.42);
  animation: ${scrimIn} 240ms ${EASE} both;
  transition: opacity 200ms ${EASE};
`;

/*
 * 넓은 화면에서는 가운데의 흰 면, 좁은 화면에서는 아래에서 올라오는 시트다.
 * 길면 안에서 넘긴다 - 뒤의 화면은 움직이지 않는다.
 */
export const SheetPanel = styled.div`
  position: relative;
  width: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--sheet);
  color: var(--ink);
  ${float}

  ${WIDE} {
    max-width: 560px;
    max-height: min(86vh, 860px);
    padding: 34px 36px 30px;
    ${squircle(30)}
    animation: ${panelIn} 320ms ${EASE} both;
    transition:
      opacity 200ms ${EASE},
      transform 200ms ${EASE};
  }

  ${NARROW} {
    max-height: 92dvh;
    padding: 10px 22px calc(22px + env(safe-area-inset-bottom));
    border-radius: 28px 28px 0 0;
    animation: ${sheetIn} ${DUR.sheet}ms ${EASE_SHEET} both;
    transition: transform 220ms ${EASE};
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

/* 시트의 손잡이. 좁은 화면에서만 보인다. */
export const SheetGrip = styled.span`
  display: none;

  ${NARROW} {
    display: block;
    width: 40px;
    height: 5px;
    margin: 0 auto 18px;
    border-radius: 3px;
    background: var(--line-strong);
    opacity: 0.5;
  }
`;

export const SheetLayer = styled.div`
  position: fixed;
  inset: 0;
  z-index: 96;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;

  ${NARROW} {
    align-items: flex-end;
    padding: 0;
  }

  /* 닫힐 때는 나온 길로 돌아간다. */
  &[data-leaving] ${SheetScrim} {
    opacity: 0;
  }
  ${WIDE} {
    &[data-leaving] ${SheetPanel} {
      opacity: 0;
      transform: translateY(10px) scale(0.985);
      animation: none;
    }
  }
  ${NARROW} {
    &[data-leaving] ${SheetPanel} {
      transform: translateY(100%);
      animation: none;
    }
  }
`;

/* ─── 개요의 "내 팀" ──────────────────────────────────────────────────── */

export const MineHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 38px;

  h3 {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink-2);
  }
`;

export const MineEdit = styled.button`
  ${pillSmall}
  ${press}
  height: 36px;
  padding: 0 14px 0 12px;
  font-size: 13.5px;

  ${NARROW} {
    height: 48px;
  }
`;

export const MineBody = styled.a`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  column-gap: 16px;
  margin-top: 14px;

  /* 로고가 없으면 번호가 그 자리에 선다. 번호는 폭이 좁아 간격을 줄인다. */
  &[data-plain] {
    column-gap: 6px;
  }
`;

export const MineName = styled.span`
  display: block;
  min-width: 0;

  b {
    ${poster}
    display: block;
    font-size: 27px;
    line-height: 1.2;
    letter-spacing: -0.04em;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
  span {
    display: block;
    margin-top: 4px;
    font-size: 16px;
    font-weight: 650;
    letter-spacing: -0.02em;
    line-height: 1.4;
    color: var(--ink);
    word-break: keep-all;
    overflow-wrap: anywhere;
  }

  ${WIDE} {
    b {
      font-size: 30px;
    }
  }
`;

export const MinePitch = styled.p`
  margin-top: 16px;
  font-size: 15px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

export const MineAsk = styled.p`
  margin-top: 16px;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-2);
  word-break: keep-all;

  strong {
    font-weight: 700;
    color: var(--ink);
  }
`;

export const MineFoot = styled.a`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 50px;
  margin-top: 18px;
  border-top: 1px solid var(--line);
  font-size: 13.5px;
  color: var(--ink-3);
  ${rowHover}

  > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  > span:last-child {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-weight: 600;
    color: var(--ink-2);
  }
  /* 화살표는 늘 보인다. 이 줄은 줄 전체가 아니라 끝의 말이 갈 곳을 알린다. */
  [data-go] {
    opacity: 1;
    transform: none;
  }
  @media (hover: hover) {
    &:hover [data-go] {
      transform: translateX(3px);
    }
  }
`;

export const Saved = styled.p`
  min-height: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-2);

  &:not(:empty) {
    margin-top: 10px;
    ${rise()}
  }
`;
