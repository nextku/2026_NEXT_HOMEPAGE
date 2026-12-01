import styled, { css } from "styled-components";

import { EASE, NARROW, WIDE, posterLatin, squircle } from "styles/demoday/base";
import { DUR, fade, rise } from "styles/demoday/motion";

import { NO_RAIL, Plain, RAIL, Small, enter, input, keepPill, reach } from "./ui";

/*
 * 운영 화면의 조판.
 *
 * 일하는 화면이다. 한눈에 훑고 바로 누를 수 있어야 하므로 꾸미지 않는다: 사람
 * 한 명이 한 줄, 줄 사이는 가는 줄, 누르는 것은 줄의 오른쪽 끝. 통계도 상자에
 * 담지 않고 이름-값 줄로 늘어놓는다.
 *
 * 아래쪽의 이름들(Rows, Field, Approve, Chip, StatRow...)은 components/member 의
 * 기수 · 통계 · 홈커밍 부품이 예전 스타일 파일에서 쓰던 이름 그대로다. 부품의
 * 일은 건드리지 않고 조판만 갈아 끼우려고 같은 이름을 맞췄다.
 */

/* ─── 본문 자리 ───────────────────────────────────────────────────────── */

/* 탭의 내용. 탭을 바꾸면 옅은 데서 나타난다(자리는 움직이지 않는다). */
export const Pane = styled.div`
  min-width: 0;
  ${fade()}

  ${NO_RAIL} {
    margin-top: 22px;
  }
  ${RAIL} {
    padding-top: 4px;
  }
`;

/* ─── 사람 한 줄 ──────────────────────────────────────────────────────── */

export const Rows = styled.ul`
  list-style: none;

  ${NO_RAIL} {
    border-top: 1px solid var(--line-strong);
  }
  ${enter}
`;

/*
 * $beside: 좁은 화면에서도 단추가 이름 옆에 선다(학회원 줄의 "수정"). 승인 대기 줄은
 * 단추가 그 줄의 일이라 아래에 따로 서지만, 수정은 드물게 누르는 것이라 한 줄을
 * 통째로 내주면 목록이 절반쯤 길어진다.
 */
export const Row = styled.li<{ $beside?: boolean }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px 20px;
  padding: 15px 0;
  border-bottom: 1px solid var(--line);

  ${NARROW} {
    grid-template-columns: ${(p) => (p.$beside ? "minmax(0, 1fr) auto" : "minmax(0, 1fr)")};
    ${(p) => p.$beside && "column-gap: 12px;"}
  }
`;

export const Who = styled.div<{ $dim?: boolean }>`
  min-width: 0;
  /* 판단이 끝난 줄은 물러난다. 아직 볼 줄이 눈에 먼저 들어와야 한다. */
  opacity: ${(p) => (p.$dim ? 0.5 : 1)};
  transition: opacity ${DUR.pop}ms ${EASE};

  strong {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  /* 이름 옆의 한마디. 기수와 직책, 또는 운영진 권한이 있는 사람임을 글자로만 알린다. */
  strong small {
    margin-left: 8px;
    font-size: 13.5px;
    font-weight: 550;
    color: var(--ink-2);
  }
  p {
    margin-top: 2px;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--ink-3);
    overflow-wrap: anywhere;
  }
`;

/*
 * 명단 대조 결과. 세 가지 무게로 가른다.
 *   맞음          - 잉크, 체크 하나. 그대로 승인하면 된다.
 *   확인이 필요함  - 도장색 글자. 이름은 있는데 기수가 다르거나, 그 기수 명단에 없다.
 *   대조할 수 없음 - 옅은 글자. 사이트 명단에 그 기수가 없을 뿐이라 경고가 아니다.
 * 예전에는 뒤의 둘이 같은 색이어서, 명단이 없는 최근 기수 신청이 전부 경고로 보였다.
 */
export const Match = styled.p<{ $tone: "ok" | "warn" | "none" }>`
  && {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin-top: 5px;
    font-weight: ${(p) => (p.$tone === "none" ? 450 : 600)};
    color: ${(p) =>
      p.$tone === "ok" ? "var(--ink)" : p.$tone === "warn" ? "var(--stamp)" : "var(--ink-3)"};
  }
  svg {
    flex: none;
    margin-top: 3px;
  }
`;

export const RowActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;

  ${NARROW} {
    justify-content: flex-start;
  }
`;

/*
 * 승인과 거절. 승인이 이 화면에서 가장 자주 누르는 것이라 잉크 면이고 넓다.
 * 좁은 화면에서는 줄의 폭을 나눠 쓴다 - 엄지로 다섯 명을 잇달아 누를 수 있게.
 */
export const Decide = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  ${fade()}

  /* 좁은 화면에서도 줄 폭을 다 채우지 않는다. 검은 막대가 줄마다 서면 이름보다 단추가 먼저 보인다. */
  ${NARROW} {
    > :first-child {
      min-width: 132px;
    }
  }
`;

export const Approve = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  min-width: 76px;
  padding: 0 20px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 700;
  white-space: nowrap;
  background: var(--ink);
  color: var(--paper);
  transition:
    transform ${DUR.press}ms ${EASE},
    opacity ${DUR.hover}ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.4;
  }
  @media (hover: hover) {
    &:hover:not(:disabled) {
      opacity: 0.86;
    }
  }

  ${NARROW} {
    height: 48px;
  }
  ${keepPill}
`;

export const Reject = styled(Small)`
  height: 40px;
  padding: 0 16px;
  font-size: 14px;

  ${NARROW} {
    height: 48px;
    padding: 0 20px;
  }
`;

/* 판단한 뒤 그 자리에 남는 말과 되돌리기. 단추가 있던 자리에서 바뀐다. */
export const Verdict = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px 10px;
  min-height: 40px;
  font-size: 14px;
  font-weight: 650;
  ${fade()}

  > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  > span[data-quiet] {
    font-weight: 500;
    color: var(--ink-3);
  }

  ${NARROW} {
    justify-content: space-between;
    min-height: 48px;
  }
`;

/* 줄 아래로 펼쳐지는 자리(거절 사유, 정보 수정). 줄 전체 폭을 쓴다. */
export const Expand = styled.div`
  grid-column: 1 / -1;
  display: grid;
  gap: 18px;
  padding: 20px;
  background: var(--sunken);
  ${squircle(20)}
  ${rise()}

  ${NARROW} {
    padding: 18px 16px;
  }
`;

export const EditGrid = styled.div`
  display: grid;
  gap: 16px;

  ${WIDE} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

export const Wide = styled.div`
  ${WIDE} {
    grid-column: 1 / -1;
  }
`;

export const Segs = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

/* 눌린 면 위에 놓이는 알약. 바닥이 이미 옅은 회색이라 흰 면으로 띄운다. */
export const Seg = styled.button<{ $on: boolean }>`
  height: 38px;
  padding: 0 15px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: ${(p) => (p.$on ? 700 : 550)};
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "var(--sheet)")};
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE},
    color ${DUR.hover}ms ${EASE};

  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 44px;
  }
  ${reach}
  ${keepPill}
`;

/* 학회원을 찾는 칸과 그 결과의 수. 목록 바로 위에 붙는다. */
export const Find = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  padding: 10px 0 16px;

  > input {
    flex: 1 1 260px;
    max-width: 380px;
  }
  > span {
    font-size: 13.5px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }

  ${NARROW} {
    padding-top: 0;

    > input {
      max-width: none;
    }
  }
`;

/* ─── 명단 등록 ───────────────────────────────────────────────────────── */

/*
 * 붙여넣는 칸과 그것이 어떻게 읽혔는지. 넓은 화면에서는 나란히 둔다 - 붙여넣는
 * 순간 옆에서 결과가 보여야 한다. 아래에 두면 긴 명단에서는 화면 밖이었다.
 */
export const RosterGrid = styled.div`
  display: grid;
  gap: 20px;

  ${RAIL} {
    margin-top: 22px;
  }

  ${RAIL} {
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    align-items: start;
    gap: 28px;
  }
`;

export const RosterSide = styled.div`
  display: grid;
  gap: 16px;

  ${RAIL} {
    position: sticky;
    top: 104px;
    padding-top: 30px;
  }
`;

export const Preview = styled.div`
  padding: 16px 18px;
  background: var(--sunken);
  font-size: 14px;
  line-height: 1.7;
  ${squircle(16)}

  strong {
    font-weight: 700;
  }
  ul {
    margin-top: 6px;
    list-style: none;
    color: var(--ink-2);
    overflow-wrap: anywhere;
  }
`;

export const PreviewSkipped = styled.div`
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--line);

  strong {
    color: var(--stamp);
  }
`;

/* 할 일이 없는 화면. 한 줄의 말과, 다음에 할 만한 일 하나. */
export const Blank = styled.div`
  display: grid;
  justify-items: start;
  gap: 16px;
  padding: 34px 0 8px;

  p {
    max-width: 520px;
    font-size: 15.5px;
    line-height: 1.65;
    color: var(--ink-2);
    word-break: keep-all;
  }
`;

/* ─── 아래: components/member 부품이 쓰는 이름 ─────────────────────────── */

export const Empty = styled.p`
  padding: 40px 0;
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Notice = styled.p<{ $bad?: boolean }>`
  padding: 13px 16px;
  background: var(--sunken);
  color: ${(p) => (p.$bad ? "var(--danger)" : "var(--ink-2)")};
  font-size: 14px;
  line-height: 1.6;
  ${squircle(14)}
`;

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

export const Input = styled.input`
  ${input}
`;

/*
 * 기수 부품(components/member/Generations)이 쓰는 단추들.
 * 기수를 더하는 일은 한 해에 두 번이다. 잉크 면으로 세우면 이 화면에서 가장
 * 드문 일이 가장 무겁게 보여서 옅은 알약으로 둔다.
 */
export const Add = Plain;
export const Remove = styled(Plain)`
  color: var(--danger);
`;
export const Quiet = Small;

export const Chip = styled.button<{ $on: boolean }>`
  flex: none;
  height: 38px;
  padding: 0 15px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: ${(p) => (p.$on ? 700 : 550)};
  white-space: nowrap;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE},
    color ${DUR.hover}ms ${EASE};

  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 44px;
  }
  ${reach}
  ${keepPill}
`;

/* 기수 */

export const GenTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 0 16px;
  border-bottom: 1px solid var(--line);

  ${NO_RAIL} {
    padding-top: 0;
    border-bottom-color: var(--line-strong);
  }
`;

export const GenHint = styled.p`
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const GenRow = styled.li<{ $open?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
`;

/* 활동 중인 기수는 잉크로, 끝난 기수는 옅게. 점을 찍지 않는다. */
export const GenNo = styled.strong<{ $open?: boolean }>`
  ${posterLatin}
  font-variation-settings: "wdth" 78;
  min-width: 62px;
  font-size: 23px;
  line-height: 1;
  color: ${(p) => (p.$open ? "var(--ink)" : "var(--ink-3)")};
`;

export const GenPeriod = styled.span`
  min-width: 190px;
  font-size: 14px;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
`;

export const GenCounts = styled.span`
  flex: 1;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  font-size: 14px;
  color: var(--ink-2);

  b {
    font-weight: 700;
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }
  em {
    font-style: normal;
    color: var(--ink-3);
  }
`;

export const GenEdit = styled.div`
  flex-basis: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 14px;
  margin-top: 6px;
  padding: 18px;
  background: var(--sunken);
  ${squircle(18)}

  > label,
  > div {
    flex: 0 1 190px;
  }
`;

/* 통계 */

export const LiveBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  padding-top: 20px;
  padding-bottom: 22px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--line);
`;

export const LiveCount = styled.strong`
  ${posterLatin}
  font-size: 52px;
  line-height: 0.9;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
`;

export const LiveLabel = styled.span`
  font-size: 15px;
  color: var(--ink-2);
`;

export const LivePaths = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin-left: auto;
  font-size: 13.5px;
  color: var(--ink-3);

  b {
    font-weight: 700;
    color: var(--ink-2);
    font-variant-numeric: tabular-nums;
  }
`;

export const StatBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 30px;
`;

export const Funnel = styled.ol`
  list-style: none;
  display: grid;
  gap: 18px;
  margin-bottom: 48px;
`;

export const FunnelStep = styled.li<{ $ratio: number; $last: boolean }>`
  display: grid;
  gap: 8px;

  & > div:first-child {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
  }
  .label {
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.02em;
  }
  .count {
    ${posterLatin}
    font-variation-settings: "wdth" 78;
    font-size: 23px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .count small {
    margin-left: 4px;
    font-family: var(--f-ui);
    font-size: 13px;
    font-weight: 500;
    color: var(--ink-3);
  }
  .track {
    height: 6px;
    border-radius: 999px;
    background: var(--sunken);
    overflow: hidden;
  }
  /* 막대는 전부 잉크다. 주황은 색면과 주된 버튼에만 쓴다. */
  .fill {
    display: block;
    height: 100%;
    width: ${(p) => Math.max(p.$ratio * 100, 1.2)}%;
    border-radius: 999px;
    background: var(--ink);
    transition: width 500ms ${EASE};
  }
`;

export const FunnelDrop = styled.p`
  font-size: 13.5px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;

  b {
    font-weight: 700;
    color: var(--ink-2);
  }
`;

export const StatGrid = styled.div`
  display: grid;
  gap: 40px;

  ${WIDE} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 44px;
  }
`;

export const StatBlock = styled.section`
  min-width: 0;

  > h2 {
    padding-bottom: 12px;
    border-bottom: 1px solid var(--line-strong);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
`;

export const StatRows = styled.ul`
  list-style: none;
`;

/* 이름-값 한 줄. 값의 크기는 줄 아래의 가는 잉크 선 길이로 함께 말한다. */
export const StatRow = styled.li<{ $ratio: number }>`
  position: relative;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 0 13px;
  border-bottom: 1px solid var(--line);
  font-size: 14.5px;

  &::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: -1px;
    width: ${(p) => Math.max(p.$ratio * 100, 0.8)}%;
    height: 2px;
    background: var(--ink);
  }

  span {
    color: var(--ink-2);
    overflow-wrap: anywhere;
  }
  strong {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  strong em {
    margin-left: 5px;
    font-style: normal;
    font-weight: 500;
    font-size: 13px;
    color: var(--ink-3);
  }
`;

export const Chart = styled.div`
  position: relative;
  margin: 18px 0 40px;
  color: var(--ink);
  /* 커서를 얹는 곳이 곧 값을 읽는 곳이다. 글자 선택이 끼어들면 방해가 된다. */
  user-select: none;
  touch-action: pan-y;

  svg {
    display: block;
  }
`;

export const ChartAxis = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: -6px;
  font-size: 12.5px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
`;

export const ChartTip = styled.div`
  position: absolute;
  top: -4px;
  display: grid;
  gap: 1px;
  padding: 7px 11px;
  background: var(--ink);
  color: var(--paper);
  white-space: nowrap;
  pointer-events: none;
  ${squircle(10)}

  strong {
    font-size: 14px;
    font-weight: 750;
    font-variant-numeric: tabular-nums;
  }
  span {
    font-size: 12px;
    opacity: 0.66;
  }
`;

/** 구역 사이. */
export const gap = css`
  margin-top: 44px;
`;
