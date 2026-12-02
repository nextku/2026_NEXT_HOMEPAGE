import styled, { css, keyframes } from "styled-components";

import { EASE, NARROW, WIDE, poster, posterLatin, squircle } from "./base";
import { DUR, fade as fadeIn, press, rise as riseIn, rowHover, stagger } from "./motion";

/*
 * 평가 화면의 조판.
 *
 * 평가는 읽는 일이다. 그래서 글은 트래커와 같은 자리에 같은 모양으로 두고,
 * 채점은 옆의 흰 면 한 장에 모은다(DESIGN.md 5: 흰 면은 한 화면에 한 번).
 * 목록과 집계는 면 없이 줄과 여백으로만 나눈다.
 */

/* ─── 목록 화면 ───────────────────────────────────────────────────────── */

/*
 * 머리 아래의 손잡이 줄: 회차를 고르는 칸과 운영 설정.
 *
 * 처음에는 여섯 회차가 같은 크기의 탭으로 놓여 있었다. 평가하는 사람에게 중요한
 * 회차는 하나(지금 평가 중인 것)이고 나머지는 지난 기록이거나 아직 오지 않은
 * 것이라, 같은 무게로 늘어놓을 이유가 없었다(2026-12-02). 고르는 칸 하나로 줄였다.
 */
export const HeadTools = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 16px 0 30px;
  /*
     이 줄은 움직이지 않는다. 고르는 칸이 여기 있는데, 좁은 화면에서 그 목록은
     화면에 붙는 시트다. 움직임(transform)이 걸린 덩어리 안에서는 시트가 화면이
     아니라 그 덩어리를 기준으로 잡히고, 투명도만 움직여도 목록이 뒤의 줄들 아래로
     깔릴 수 있다. 같은 이유로 머리(header) 밖에 둔다.
  */

  /* 고르는 칸과 옆의 단추의 높이를 맞춘다. */
  ${WIDE} {
    margin-bottom: 40px;

    > div > button {
      height: 38px;
    }
  }
  ${NARROW} {
    > a,
    > button {
      height: 44px;
    }
  }
`;

/*
 * 이 화면에서 가장 크게 보여야 하는 것: 지금 어디까지 왔는가.
 * 면을 깔지 않는다. 큰 숫자 하나와 그 옆의 다음 행동 하나로 선다.
 */
export const Band = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 20px 28px;
  padding: 2px 0 34px;
  ${riseIn(90)}

  ${NARROW} {
    grid-template-columns: minmax(0, 1fr);
    padding-bottom: 26px;

    > a,
    > button {
      width: 100%;
    }
  }
`;

export const BandLabel = styled.p`
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink-2);
`;

export const BandCount = styled.p`
  ${posterLatin}
  font-variation-settings: "wdth" 78;
  margin-top: 6px;
  font-size: 60px;
  line-height: 0.96;
  font-variant-numeric: tabular-nums;

  small {
    margin-left: 10px;
    font-size: 28px;
    color: var(--ink-3);
  }

  ${WIDE} {
    font-size: 76px;

    small {
      font-size: 32px;
    }
  }
`;

/* 숫자가 아니라 말로 서는 상태(공개됨, 모두 끝남). 숫자와 같은 자리에 같은 무게로 놓인다. */
export const BandWord = styled.p`
  ${poster}
  margin-top: 8px;
  font-size: 34px;
  line-height: 1.14;
  letter-spacing: -0.04em;
  word-break: keep-all;

  ${WIDE} {
    font-size: 44px;
  }
`;

export const BandNote = styled.p`
  margin-top: 12px;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-3);
  word-break: keep-all;

  strong {
    font-weight: 650;
    color: var(--ink);
  }
`;

/*
 * 칸 하나가 글 하나다. 끝낸 것은 잉크로 차고, 쓰다 만 것은 반쯤, 아직인 것은 빈 줄.
 * 색으로 가르지 않고 면의 무게로 가른다(DESIGN.md 6).
 */
export const Meter = styled.div<{ $n: number; $tight?: boolean }>`
  display: grid;
  grid-template-columns: repeat(${(p) => Math.max(p.$n, 1)}, minmax(0, 1fr));
  gap: ${(p) => (p.$tight ? 3 : 4)}px;
  width: 100%;
  max-width: ${(p) => (p.$tight ? "96px" : `${Math.min(Math.max(p.$n, 1) * 62, 372)}px`)};
  margin-top: ${(p) => (p.$tight ? 0 : 16)}px;

  i {
    height: ${(p) => (p.$tight ? 6 : 8)}px;
    border-radius: 4px;
    background: var(--line);
    transition: background-color 240ms ${EASE};
  }
  i[data-s="draft"] {
    background: var(--line-strong);
  }
  i[data-s="done"] {
    background: var(--ink);
  }
`;

/* 목록의 작은 머리. 줄들이 무엇의 목록인지 한마디로 말한다. */
export const ListHead = styled.h2`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;

  span {
    font-size: 14px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

/* 줄의 묶음. 화면이 열릴 때 위에서부터 차례로 올라온다. */
export const Rows = styled.div`
  ${stagger(40, 120)}
`;

export const TextButton = styled.button`
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--sunken);
  font-size: 13.5px;
  font-weight: 650;
  white-space: nowrap;
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.5;
  }

  ${NARROW} {
    height: 40px;
  }
`;

/* 평가자를 고르는 자리. 이름 하나가 누르는 칸 하나다. */
export const Picker = styled.div`
  /* 자리 이동 없이 나타난다. 열릴 때 아래 줄들이 밀리는데, 그 위에 움직임까지 얹으면 어지럽다. */
  ${fadeIn()}
`;

export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 14px 0 6px;
`;

export const Chip = styled.button<{ $on: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 15px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: ${(p) => (p.$on ? 700 : 500)};
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
  transition: transform 120ms ${EASE}, background-color 120ms ${EASE};

  small {
    font-size: 12.5px;
    font-weight: 500;
    opacity: 0.66;
  }
  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 44px;
  }
`;

export const Hint = styled.p`
  padding: 8px 0 14px;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 6px 0 16px;

  ${NARROW} {
    > * {
      flex: 1;
    }
  }
`;

/* 팀 한 줄. 이름 아래에 낸 때와 감점이 한 줄 더 붙는다. */
/* 로고 칸($logo)은 번호와 이름 사이에 선다. 트래커 목록의 줄(hub 의 TeamRow)과 같은 칸 나눔이다. */
const teamRow = css<{ $logo?: boolean }>`
  position: relative;
  display: grid;
  grid-template-columns: ${(p) => (p.$logo ? "38px 40px minmax(0, 1fr) auto" : "38px minmax(0, 1fr) auto")};
  align-items: center;
  column-gap: 6px;
  min-height: 66px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);

  /*
     화살표는 줄 끝에 겹쳐 둔다. 자리를 따로 잡으면 상태 글자가 머리의 오른쪽
     끝선에서 안으로 들어가 보인다. 올리면 상태가 왼쪽으로 비켜서고 그 자리에
     화살표가 나타난다.
  */
  [data-go] {
    position: absolute;
    right: 0;
    top: 50%;
    margin-top: -8px;
    color: var(--ink);
  }
`;

export const TeamLink = styled.a<{ $logo?: boolean }>`
  ${teamRow}
  ${press}
  ${rowHover}

  @media (hover: hover) {
    &&:hover > [data-end] {
      transform: translateX(-26px);
    }
  }
`;

/* 누를 수 없는 줄(내지 않은 팀). 번호와 이름을 한 단계 가라앉혀 누를 수 있는 줄과 가른다. */
export const TeamStill = styled.div<{ $logo?: boolean }>`
  ${teamRow}

  > span:first-child,
  b {
    color: var(--ink-3);
  }
`;

export const TeamText = styled.span`
  min-width: 0;
  /* 이름이 길어 끝까지 차도 오른쪽의 상태 글자와 한 구절로 붙어 읽히지 않게 한다. */
  padding-right: 10px;
  display: grid;
  gap: 2px;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 15px;
    color: var(--ink-2);
  }
  > span b {
    margin-right: 8px;
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--ink);
  }
  > small {
    font-size: 13px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
  /* "감점 0.5" 는 한 덩어리로 넘어간다. 숫자만 다음 줄로 떨어지면 읽기 어렵다. */
  > small em {
    font-style: normal;
    font-weight: 600;
    color: var(--stamp);
    white-space: nowrap;
  }
`;

/* ─── 공개 ────────────────────────────────────────────────────────────── */

export const Block = styled.section`
  margin-top: 44px;

  ${WIDE} {
    margin-top: 56px;
  }
`;

export const BlockHead = styled.h3`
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

/* 이름과 값. 평가자별 진행, 팀별 점수에 쓴다. */
export const Line = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  border-bottom: 1px solid var(--line);
  font-size: 15px;

  > span:first-child b {
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  > span:first-child small {
    margin-left: 8px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
  > span:first-child em {
    margin-left: 8px;
    font-style: normal;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--stamp);
  }
`;

/* 평가자 한 사람의 진행: 이름 · 칸 · 몇 개 중 몇 개. 좁은 화면에서는 칸을 뺀다(글자가 같은 것을 말한다). */
export const Progress = styled(Line)`
  grid-template-columns: minmax(0, 1fr) 96px 92px;

  > span:last-child {
    justify-self: end;
  }

  ${NARROW} {
    grid-template-columns: minmax(0, 1fr) auto;

    > div {
      display: none;
    }
  }
`;

export const Num = styled.span<{ $dim?: boolean }>`
  ${posterLatin}
  font-variation-settings: "wdth" 78;
  font-size: 21px;
  line-height: 1;
  color: ${(p) => (p.$dim ? "var(--ink-3)" : "var(--ink)")};
  font-variant-numeric: tabular-nums;

  small {
    margin-left: 3px;
    font-family: var(--f-ui);
    font-size: 13px;
    font-weight: 500;
    color: var(--ink-3);
  }
`;

/* 선정 팀을 고르는 줄. 고른 줄의 동그라미가 잉크로 찬다. */
export const PickRow = styled.button<{ $on: boolean }>`
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px;
  width: 100%;
  min-height: 54px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  font-size: 15px;

  > i {
    width: 19px;
    height: 19px;
    border-radius: 50%;
    border: 1.5px solid ${(p) => (p.$on ? "var(--ink)" : "var(--line-strong)")};
    background: ${(p) =>
      p.$on ? "radial-gradient(circle, var(--ink) 0 46%, transparent 50%)" : "transparent"};
  }
  > span b {
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  > span small {
    margin-left: 8px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
`;

export const FieldLabel = styled.label`
  display: block;
  margin: 20px 0 8px;
  font-size: 14px;
  font-weight: 650;

  span {
    margin-left: 8px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

const pill = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 50px;
  padding: 0 26px;
  border-radius: 999px;
  font-size: 15.5px;
  font-weight: 700;
  white-space: nowrap;
  transition:
    transform ${DUR.press}ms ${EASE},
    opacity ${DUR.press}ms ${EASE},
    filter ${DUR.hover}ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.4;
  }
  /* 주된 단추는 올리면 살짝 밝아진다(DESIGN.md 10). */
  @media (hover: hover) {
    &:hover:not(:disabled) {
      filter: brightness(1.06);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Go = styled.button`
  ${pill}
  background: var(--field);
  color: var(--on-field);
`;

export const GoLink = styled.a`
  ${pill}
  background: var(--ink);
  color: var(--paper);

  svg {
    transition: transform ${DUR.hover}ms ${EASE};
  }
  @media (hover: hover) {
    &:hover svg {
      transform: translateX(3px);
    }
  }
`;

/* 잉크 면의 단추. 주황은 아니지만 가볍게 누를 것도 아닌 동작에 쓴다. */
export const Dark = styled.button`
  ${pill}
  background: var(--ink);
  color: var(--paper);
`;

export const Plain = styled.button`
  ${pill}
  padding: 0 20px;
  background: var(--sunken);
  color: var(--ink);
`;

export const Bad = styled.p`
  margin-top: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--danger);
`;

/*
 * 공개하는 자리. 이 화면의 흰 면 한 장이다(DESIGN.md 5).
 *
 * 처음에는 진행, 점수, 선정, 단추가 화면 아래로 흩어져 있어서 공개를 누를 때
 * 무엇이 공개되는지가 한눈에 들어오지 않았다. 되돌릴 수 없는 일이라, 그 판단에
 * 필요한 것을 한 면에 모으고 단추를 그 면의 끝에 둔다.
 */
export const Sheet = styled.section`
  margin-top: 52px;
  padding: 26px 20px 22px;
  background: var(--sheet);
  /* 위의 "공개 준비" 로 내려왔을 때 떠 있는 내비게이션에 가리지 않게. */
  scroll-margin-top: 20px;
  ${squircle(28)}

  /*
     화면에 들어올 때 한 번 올라온다(DESIGN.md 10, 접힌 아래 구역). 다 올라온 뒤에는
     transform 을 남기지 않는다 - 이 안의 글상자와 이름 카드가 제자리를 잃지 않게.
  */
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
    margin-top: 64px;
    padding: 34px 36px 30px;
    scroll-margin-top: 100px;
  }
`;

/* div 다. header 로 두면 뼈대의 머리 움직임이 여기까지 걸린다(이 면은 따로 나타난다). */
export const SheetHead = styled.div`
  h2 {
    ${poster}
    font-size: 25px;
    letter-spacing: -0.04em;
  }
  p {
    margin-top: 8px;
    font-size: 14.5px;
    line-height: 1.6;
    color: var(--ink-3);
    word-break: keep-all;
  }

  ${WIDE} {
    h2 {
      font-size: 29px;
    }
  }
`;

export const Part = styled.div`
  margin-top: 30px;
`;

export const PartHead = styled.h3`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;

  /* 제목 옆의 한마디. 제목보다 가볍게 둔다. */
  small {
    margin-left: 8px;
    font-size: 14px;
    font-weight: 450;
    letter-spacing: -0.012em;
    color: var(--ink-3);
  }

  ${NARROW} {
    > span > small {
      display: block;
      margin: 2px 0 4px;
      line-height: 1.5;
    }
  }
`;

/* 설정 한 줄: 왼쪽에 무엇인지, 오른쪽에 손잡이. 공개 방식에 쓴다. */
export const Option = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 232px;
  align-items: center;
  gap: 10px 20px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);

  b {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  p {
    margin-top: 2px;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--ink-3);
    word-break: keep-all;
  }

  ${NARROW} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

/*
 * 면의 끝. 왼쪽이 "지금 누르면 무슨 일이 일어나는가", 오른쪽이 단추다.
 * 확인을 물을 때도 같은 자리에서 글과 단추만 바뀐다 - 눈이 옮겨 가지 않는다.
 */
export const SheetFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 20px;
  margin-top: 28px;
  ${fadeIn()}

  > p {
    flex: 1 1 260px;
    min-width: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--ink-2);
    word-break: keep-all;
  }
  > p b {
    display: block;
    margin-bottom: 2px;
    font-size: 15.5px;
    font-weight: 700;
    color: var(--ink);
  }
  > div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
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

/* ─── 채점 화면 ───────────────────────────────────────────────────────── */

/* 넓은 화면에서는 글과 채점이 나란히 놓인다. 글의 폭은 트래커와 같다. */
export const Split = styled.div`
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  /* 아래는 떠 있는 막대와 탭 바가 가리지 않을 만큼 비운다. */
  padding: 18px 22px 132px;

  ${WIDE} {
    padding: 108px 24px 120px;
  }

  @media (min-width: 1180px) {
    max-width: 1168px;
    display: grid;
    grid-template-columns: minmax(0, 712px) 372px;
    justify-content: space-between;
    align-items: start;
    column-gap: 36px;
  }
`;

export const Side = styled.aside`
  margin-top: 8px;
  /* "평가 쓰기" 로 내려왔을 때 떠 있는 내비게이션에 가리지 않게. */
  scroll-margin-top: 20px;

  ${WIDE} {
    scroll-margin-top: 104px;
  }

  @media (min-width: 1180px) {
    position: sticky;
    /* 떠 있는 내비게이션 아래에 선다. */
    top: 96px;
    margin-top: 22px;
    max-height: calc(100vh - 120px);
    overflow-y: auto;
    scrollbar-width: none;
    /* 칸이 화면보다 길면 아래가 잘린다. 잘린 끝도 면의 모서리처럼 둥글게 보이게 한다. */
    ${squircle(28)}
  }
`;

export const Panel = styled.div`
  padding: 22px 20px 20px;
  background: var(--sheet);
  ${squircle(28)}

  ${WIDE} {
    padding: 26px 26px 24px;
  }
`;

export const PanelHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  h2 {
    ${poster}
    font-size: 25px;
    letter-spacing: -0.04em;
  }
`;

export const Pager = styled.div`
  display: flex;
  gap: 4px;

  a,
  span {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--sunken);
    color: var(--ink);
    transition: transform 120ms ${EASE};
  }
  a:active {
    transform: scale(0.94);
  }
  span {
    opacity: 0.35;
  }

  ${NARROW} {
    a,
    span {
      width: 44px;
      height: 44px;
    }
  }
`;

/*
 * 이 회차에서 평가할 글들. 칸 하나가 글 하나이고 숫자는 팀 번호다.
 *
 * 평가자는 다섯 장을 이어서 본다. 지금 몇 번째인지, 어느 것이 남았는지가 늘
 * 보여야 하고, 목록으로 돌아가지 않고도 다른 글로 건너갈 수 있어야 한다.
 *   끝낸 글   잉크로 찬다
 *   쓰다 만 글 가라앉은 면
 *   아직      테두리만
 *   지금 글   바깥에 고리가 선다
 */
export const Steps = styled.nav`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 14px;

  a {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    ${posterLatin}
    font-variation-settings: "wdth" 78;
    font-size: 16px;
    line-height: 1;
    color: var(--ink-2);
    box-shadow: inset 0 0 0 1.5px var(--line-strong);
    transition:
      transform ${DUR.press}ms ${EASE},
      background-color 240ms ${EASE},
      color 240ms ${EASE},
      box-shadow 240ms ${EASE};
    ${squircle(12)}
  }
  a[data-s="draft"] {
    color: var(--ink);
    background: var(--sunken);
    box-shadow: none;
  }
  a[data-s="done"] {
    color: var(--paper);
    background: var(--ink);
    box-shadow: none;
  }
  a[aria-current="page"] {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }
  a:active {
    transform: scale(0.94);
  }
  @media (hover: hover) {
    a:not([data-s="done"]):hover {
      background: var(--sunken);
    }
  }

  > span {
    margin-left: 6px;
    font-size: 13.5px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  ${NARROW} {
    gap: 8px;

    a {
      width: 44px;
      height: 44px;
      font-size: 17px;
    }
  }
`;

/* 좁은 화면에서 글 위에 한 번 더 놓는 자리. 채점 칸이 글 아래에 있어 거기까지 가기 전에도 보여야 한다. */
export const StepsTop = styled.div`
  margin: 10px 0 2px;

  @media (min-width: 1180px) {
    display: none;
  }
`;

/*
 * "이 글은 읽기만 합니다" 를 말하는 한 줄. 평가자도 운영진도 남의 팀 글은 고치지
 * 못한다. 고칠 수 있는 것처럼 보이면 안 되고, 누가 고칠 수 있는지도 같이 말한다.
 */
export const ReadOnly = styled.p`
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 10px;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--ink-3);
  word-break: keep-all;

  svg {
    flex: none;
    margin-top: 3px;
  }
  b {
    font-weight: 650;
    color: var(--ink-2);
  }
`;

/* 자리 표시에서 내용으로 넘어갈 때. 툭 바뀌지 않고 옅은 데서 나타난다. */
export const Arrive = styled.div`
  ${fadeIn()}
`;

/* 지각과 마감 뒤 수정. 감점의 근거라 채점 칸 위에 둔다. */
export const Late = styled.ul`
  list-style: none;
  margin-top: 16px;
  padding: 12px 14px;
  background: var(--sunken);
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--ink-2);
  ${squircle(14)}

  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  li b {
    font-weight: 650;
    color: var(--stamp);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  li s {
    color: var(--ink-3);
  }
  button {
    flex: none;
    font-size: 13.5px;
    font-weight: 650;
    white-space: nowrap;
    text-decoration: underline;
    text-underline-offset: 3px;
    color: var(--ink);
  }
`;

export const Criterion = styled.div`
  margin-top: 22px;

  h3 {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  p {
    margin: 3px 0 10px;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--ink-3);
  }
`;

/*
 * 채점 칸의 발. 저장 상태와 "평가 완료"(끝낸 뒤에는 "다음 글")가 여기 있다.
 *
 * 넓은 화면에서 채점 칸은 화면에 붙어 따라오고, 화면이 낮으면 칸 안에서 넘긴다.
 * 그때 이 발이 아래로 밀려 보이지 않으면 끝내는 단추를 찾아 칸을 내려야 한다
 * (스크롤 막대도 숨겨 두었다). 그래서 발은 칸의 아래 끝에 늘 붙어 있다.
 */
export const FootDock = styled.div`
  @media (min-width: 1180px) {
    position: sticky;
    bottom: 0;
    z-index: 1;
    margin: 18px -26px -24px;
    padding: 0 26px 22px;
    background: var(--sheet);
    border-top: 1px solid var(--line);
  }
`;

export const PanelFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;

  @media (min-width: 1180px) {
    margin-top: 16px;
  }

  p {
    flex: 1 1 150px;
    min-width: 0;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--ink-3);
  }
  p b {
    display: block;
    font-weight: 650;
    color: var(--ink);
  }
  /* 저장 글자와 완료 상태가 바뀔 때 그 자리에서 이어진다. */
  p b > span,
  p > span {
    display: block;
    ${fadeIn()}
  }

  ${NARROW} {
    > a,
    > button {
      flex: 1 1 100%;
    }
  }
`;

/* 끝낸 뒤의 줄: 다음 글로 가는 단추가 주인이고, 완료 취소는 그 옆의 글자다. */
export const Next = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: 12px;
  ${fadeIn()}

  > a {
    flex: 1 1 auto;
    min-width: 0;
  }
  > a span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

export const Undo = styled.button`
  height: 44px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 650;
  color: var(--ink-2);
  white-space: nowrap;
  transition: background-color ${DUR.press}ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }
`;

/* 글쇠 안내. 자판이 있는 폭에서만 보인다. */
export const Keys = styled.p`
  display: none;

  @media (min-width: 1180px) and (hover: hover) {
    display: block;
    margin-top: 14px;
    font-size: 12.5px;
    line-height: 1.6;
    color: var(--ink-3);
  }

  kbd {
    display: inline-block;
    min-width: 20px;
    margin: 0 2px;
    padding: 0 5px;
    border-radius: 6px;
    background: var(--sunken);
    font: inherit;
    font-weight: 650;
    text-align: center;
    color: var(--ink-2);
  }
`;

/* 다른 평가자가 남긴 것, 공개 뒤에 모두가 읽는 평가. */
export const Voices = styled.div`
  margin-top: 28px;
`;

/*
 * 평가 하나. 읽는 순서는 "누가 · 무슨 말을 했나 · 기준마다 어떻게 봤나" 다.
 *
 * 처음에는 네 기준의 표가 말보다 위에 있었다. 받는 팀이 다음 주에 쓸 수 있는 것은
 * 말이고, 기준별 결과는 위의 요약이 이미 모아서 보여준다. 그래서 말을 본문 크기로
 * 먼저 두고, 기준은 그 아래에 한 줄로 줄였다.
 */
export const Voice = styled.article`
  padding: 20px 0 22px;
  border-top: 1px solid var(--line);

  &:first-child {
    border-top: 0;
    padding-top: 6px;
  }
  /* 요약 바로 아래의 첫 평가. 요약과 평가들 사이는 한 단계 진한 줄로 가른다. */
  &:first-of-type:not(:first-child) {
    border-top-color: var(--line-strong);
  }

  /* header 가 아니라 div 다. header 의 자식은 뼈대가 움직이는데, 다시 그려질 때마다 움직이면 안 된다. */
  > div:first-child {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  > div:first-child b {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  > div:first-child small {
    margin-left: 8px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
  > p {
    margin-top: 8px;
    font-size: 16px;
    line-height: 1.75;
    word-break: keep-all;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
  > p.none {
    font-size: 14.5px;
    color: var(--ink-3);
  }
`;

/* 네 기준의 결과. 낱말로 읽히게 하고, 한 줄로 흐르게 둔다. */
export const Marks = styled.dl`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 12px;
  font-size: 13.5px;
  line-height: 1.6;

  > div {
    display: flex;
    gap: 6px;
    white-space: nowrap;
  }
  dt {
    color: var(--ink-3);
  }
  dd {
    font-weight: 650;
    color: var(--ink-2);
  }
`;

/* ─── 평가 요약 (공개된 글 아래) ──────────────────────────────────────── */

/*
 * 받는 팀이 가장 먼저 알고 싶은 두 가지: 몇 점인가, 어디가 약했는가.
 * 왼쪽에 점수 하나를 크게, 오른쪽에 네 기준을 칸으로 놓는다. 칸은 평균만큼 찬다.
 */
export const Summary = styled.div`
  display: grid;
  gap: 22px;
  padding-bottom: 24px;

  ${WIDE} {
    grid-template-columns: 180px minmax(0, 1fr);
    align-items: start;
    gap: 36px;
    padding-bottom: 28px;
  }
`;

export const SummaryScore = styled.div`
  > p:first-child {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
  }
  > strong {
    ${posterLatin}
    font-variation-settings: "wdth" 78;
    display: block;
    margin-top: 4px;
    font-size: 60px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  > strong small {
    margin-left: 6px;
    font-size: 22px;
    color: var(--ink-3);
  }
  /* 점수를 보여주지 않는 설정일 때 그 자리에 서는 말. */
  > strong.word {
    font-family: inherit;
    font-variation-settings: normal;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1.2;
  }
  > p:last-child {
    margin-top: 10px;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    word-break: keep-all;
  }
  > p:last-child em {
    font-style: normal;
    font-weight: 600;
    color: var(--stamp);
    white-space: nowrap;
  }
`;

export const Bars = styled.dl`
  display: grid;
  gap: 10px;

  > div {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) 52px;
    align-items: center;
    gap: 12px;
    font-size: 14px;
  }
  dt {
    color: var(--ink-2);
    white-space: nowrap;
  }
  dd {
    font-weight: 700;
    text-align: right;
    white-space: nowrap;
  }
`;

const grow = keyframes`
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
`;

/* 세 칸(부족 · 충분 · 뛰어남). 찬 칸은 잉크, 빈 칸은 줄 색. 평균이 사이에 걸리면 그 칸이 그만큼만 찬다. */
export const Bar = styled.span`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;

  i {
    position: relative;
    height: 8px;
    border-radius: 4px;
    background: var(--line);
    overflow: hidden;
  }
  i::after {
    content: "";
    position: absolute;
    inset: 0;
    width: var(--fill, 0%);
    border-radius: 4px;
    background: var(--ink);
    transform-origin: left;
    animation: ${grow} 520ms ${EASE} both;
    animation-delay: calc(var(--i, 0) * 60ms + 160ms);
  }

  @media (prefers-reduced-motion: reduce) {
    i::after {
      animation: none;
    }
  }
`;

/* 머리 옆에 붙는 "평가 읽기". 내 팀 글이면 잉크 면으로 서고, 남의 글이면 가라앉은 면이다. */
export const Jump = styled.a<{ $strong: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 15px 0 14px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: ${(p) => (p.$strong ? 700 : 600)};
  color: ${(p) => (p.$strong ? "var(--paper)" : "var(--ink)")};
  background: ${(p) => (p.$strong ? "var(--ink)" : "var(--sunken)")};
  white-space: nowrap;
  position: relative;
  ${press}

  em {
    font-style: normal;
    font-weight: 500;
    opacity: 0.72;
    font-variant-numeric: tabular-nums;
  }

  /* 옆의 단추(버전 기록)와 보이는 높이를 맞추고, 누르는 자리만 위아래로 넓혀 48px 을 채운다. */
  ${NARROW} {
    &::before {
      content: "";
      position: absolute;
      inset: -5px 0;
    }
  }
`;

/* ─── 결과 (공개된 회차) ──────────────────────────────────────────────── */

const wipe = keyframes`
  from { clip-path: inset(0 0 100% 0 round 36px); }
  to   { clip-path: inset(0 0 0 0 round 36px); }
`;

const rise = keyframes`
  from { transform: translateY(22px); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
`;

const fade = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

/*
 * 결과의 색면. 주황은 허브 머리, 결과 공개, 공유 미리보기 세 곳에만 쓴다.
 * 처음 볼 때 한 번, 위에서 아래로 면이 펼쳐지고 글자가 올라온다(900~1200ms).
 */
export const ResultField = styled.section<{ $play: boolean }>`
  position: relative;
  overflow: hidden;
  margin-top: 22px;
  padding: 26px 24px 28px;
  background: var(--field);
  color: var(--on-field);
  ${squircle(30)}

  ${WIDE} {
    padding: 38px 40px 40px;
    ${squircle(36)}
  }

  ${(p) =>
    p.$play &&
    css`
      animation: ${wipe} 900ms ${EASE} both;

      /* 글자만 올라온다. 도장(div)은 면이 다 펼쳐진 뒤에 따로 찍힌다. */
      > :not(div) {
        animation: ${rise} 700ms ${EASE} both;
        animation-delay: 380ms;
      }
      > :not(div):nth-child(2) {
        animation-delay: 470ms;
      }
      > :not(div):nth-child(3) {
        animation-delay: 560ms;
      }
      > :not(div):nth-child(n + 4) {
        animation-delay: 650ms;
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: ${(p) => (p.$play ? fade : "none")} 300ms linear both;

    > :not(div) {
      animation: none;
    }
  }
`;

export const ResultLead = styled.p<{ $stamp: boolean }>`
  font-size: 14.5px;
  font-weight: 600;
  opacity: 0.72;

  /*
     좁은 화면에서는 도장이 이 줄 옆(오른쪽 위)에 놓인다. 도장 높이만큼 자리를
     잡아 두어 제목이 도장 아래에서 시작하게 한다. 제목 옆에 두면 팀 이름이
     글자 중간에서 꺾였다.
  */
  ${NARROW} {
    ${(p) =>
      p.$stamp &&
      css`
        min-height: 72px;
        padding-right: 96px;
      `}
  }
`;

/*
 * 글자 크기는 가장 긴 줄의 글자 수($n)에 맞춘다. 팀 이름은 팀이 정하는 것이라
 * 길이를 알 수 없고, 한글은 낱말 중간에서 줄이 바뀌면 읽기 어렵다. 한 글자의
 * 폭을 글자 크기의 0.9 배로 잡았다(Paperlogy 800, 좁힌 자간).
 */
export const ResultTitle = styled.h2<{ $n: number }>`
  ${poster}
  margin-top: 10px;
  font-size: ${(p) => `min(64px, calc((100vw - 92px) / ${(Math.max(p.$n, 4) * 0.9).toFixed(2)}))`};
  line-height: 1.06;
  letter-spacing: -0.045em;
  word-break: keep-all;

  ${WIDE} {
    /* 넓은 화면의 색면은 폭이 정해져 있다(712px). 안쪽 여백과 도장 자리를 뺀 482px 에 맞춘다. */
    padding-right: 150px;
    font-size: ${(p) => `${Math.min(76, 482 / (Math.max(p.$n, 4) * 0.9)).toFixed(1)}px`};
    line-height: 1.04;
  }
`;

export const ResultNote = styled.p`
  max-width: 560px;
  margin-top: 16px;
  font-size: 15.5px;
  line-height: 1.7;
  font-weight: 500;
  word-break: keep-all;
`;

export const ResultFacts = styled.dl`
  display: flex;
  flex-wrap: wrap;
  gap: 10px 40px;
  margin-top: 26px;
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;

  dt {
    margin-bottom: 2px;
    font-size: 13px;
    font-weight: 500;
    opacity: 0.66;
  }
`;

export const ResultStamp = styled.div`
  position: absolute;
  top: 18px;
  right: 18px;
  /* 좁은 화면에서는 조금 작게 찍는다. */
  transform: scale(0.76);
  transform-origin: top right;
  /* 주황 위에서는 도장의 붉은 잉크가 묻힌다. 잉크색으로 찍는다. */
  --stamp: var(--on-field);

  ${WIDE} {
    top: 34px;
    right: 38px;
    transform: none;
  }
`;

/* 점수가 열려 있을 때의 팀 줄. 순위가 아니라 점수 순으로 놓일 뿐이다. */
export const RankRow = styled.a<{ $play: boolean; $i: number }>`
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 6px;
  min-height: 64px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  ${rowHover}

  ${(p) =>
    p.$play &&
    css`
      animation: ${rise} 600ms ${EASE} both;
      animation-delay: ${760 + p.$i * 60}ms;
    `}

  &:active {
    opacity: 0.72;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
