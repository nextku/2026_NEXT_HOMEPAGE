import styled from "styled-components";

import { EASE, NARROW, WIDE, poster, posterLatin, squircle } from "./base";
import { DUR, fade, press, rise, rowHover, stagger } from "./motion";

/*
 * 트래커 목록의 조판.
 *
 * 이 화면에 온 사람이 하려는 일은 하나다: 이번 주 글을 쓰거나, 이번 주에 누가
 * 냈는지 본다. 그래서 이번 주 회차가 화면 전체이고, 여섯 회차의 일정은 옆으로
 * 물러난다. 일정은 고르는 것이 아니라 참고하는 것이다 - 탭 여섯 개를 같은 크기로
 * 늘어놓으면 여섯 개가 다 갈 곳처럼 보인다.
 *
 *   넓은 화면: 본문(왼쪽) + 일정(오른쪽 240px, 면 없이 글자만, 내려가도 따라온다)
 *   좁은 화면: 본문 아래에 일정. 아직 열리지 않은 회차는 한 줄로 접혀 있다.
 */

export const Page = styled.div`
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 18px 22px 0;

  ${WIDE} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 240px;
    column-gap: 64px;
    align-items: start;
    padding: 108px 24px 0;
  }
`;

export const Main = styled.div`
  min-width: 0;
`;

/* 다른 회차를 보는 중일 때 이번 주로 돌아가는 길. 제목 위에 선다. */
export const Back = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  margin: 0 0 4px -4px;
  padding: 0 12px 0 6px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  transition:
    background-color ${DUR.press}ms ${EASE},
    transform ${DUR.press}ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
  @media (hover: hover) {
    &:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }
  ${NARROW} {
    height: 48px;
  }
`;

export const Head = styled.header`
  margin-top: 14px;
  padding-bottom: 26px;

  ${WIDE} {
    margin-top: 22px;
    padding-bottom: 34px;
  }
`;

export const Kicker = styled.p`
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink-2);
`;

/* 회차가 제목이다. "트래커" 는 탭이 이미 말했다. */
export const Title = styled.h1`
  ${poster}
  margin-top: 8px;
  font-size: 40px;
  line-height: 1.1;
  letter-spacing: -0.04em;

  small {
    margin-left: 12px;
    font-family: var(--f-ui);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--ink-2);
    vertical-align: 0.5em;
  }

  ${WIDE} {
    font-size: 56px;
  }
`;

/*
 * 상금이 있는 회차에서만 서는 한 문장(DESIGN.md 5-1). 마감 바로 아래에서 마감보다
 * 한 단계 작게 읽힌다. 주황은 낱말 하나에만 들어간다.
 */
export const Stake = styled.p`
  margin-top: 6px;
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.5;
  word-break: keep-all;

  ${WIDE} {
    margin-top: 8px;
    font-size: 17px;
  }
`;

/* 마감. 제목 다음으로 큰 글자다 - 이 화면에서 두 번째로 알아야 하는 것. */
export const Due = styled.p`
  margin-top: 14px;
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;

  span {
    font-weight: 450;
    color: var(--ink-2);
  }

  ${WIDE} {
    font-size: 19px;
  }
`;

export const Lead = styled.p`
  margin-top: 8px;
  max-width: 52ch;
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--ink-3);
  word-break: keep-all;
`;

/* ─── 내 팀의 이번 주 (잉크 면) ───────────────────────────────────────── */

/*
 * 이 화면의 하나뿐인 면. 내 팀이 어디까지 썼는지와 할 일 하나가 있다.
 * 주황은 단추 한 곳에만 쓴다.
 */
export const Mine = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    "text stamp"
    "cta cta";
  align-items: center;
  gap: 20px 16px;
  padding: 24px 22px 22px;
  background: var(--ink);
  color: var(--paper);
  ${squircle(26)}
  ${rise(80)}

  > a {
    grid-area: cta;
  }

  ${WIDE} {
    grid-template-columns: minmax(0, 1fr) auto auto;
    grid-template-areas: "text stamp cta";
    gap: 24px;
    padding: 30px 34px 30px;
    ${squircle(30)}
  }
`;

export const MineText = styled.div`
  grid-area: text;
  min-width: 0;

  small {
    display: block;
    font-size: 14px;
    font-weight: 500;
    opacity: 0.62;
  }
  b {
    ${poster}
    display: block;
    margin-top: 8px;
    font-size: 26px;
    line-height: 1.2;
    letter-spacing: -0.04em;
    word-break: keep-all;
  }
  p {
    margin-top: 8px;
    font-size: 14.5px;
    line-height: 1.6;
    opacity: 0.78;
    word-break: keep-all;
  }

  ${WIDE} {
    b {
      font-size: 32px;
    }
  }
`;

/* 도장은 글 옆에 제자리를 갖는다. 면 위에 띄우면 좁은 면에서 단추나 글자와 겹친다. */
export const MineStamp = styled.div`
  grid-area: stamp;
  --stamp: var(--field);
`;

/* 가장 최근 결과로 가는 한 줄. 좁은 화면에서만 선다. */
export const News = styled.a`
  display: none;

  ${NARROW} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    margin-top: 12px;
    padding: 10px 18px;
    background: var(--sunken);
    font-size: 14.5px;
    line-height: 1.45;
    color: var(--ink-2);
    ${squircle(18)}
    ${press}
    ${rise(140)}

    b {
      font-weight: 700;
      color: var(--ink);
    }
    svg {
      color: var(--ink-2);
    }
  }
`;

/* ─── 여섯 팀 ─────────────────────────────────────────────────────────── */

export const Board = styled.section`
  margin-top: 40px;

  ${WIDE} {
    margin-top: 52px;
  }
`;

export const BoardHead = styled.h2`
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
    font-variant-numeric: tabular-nums;
  }
  span strong {
    font-weight: 700;
    color: var(--ink);
  }
`;

export const Rows = styled.div`
  ${stagger(40, 120)}

  > * {
    min-height: 58px;
    border-bottom: 1px solid var(--line);
  }
  ${NARROW} {
    > * {
      min-height: 56px;
    }
  }
`;

/* 줄 끝: 상태와 화살표. 화살표는 열 수 있는 줄에만 있고, 올렸을 때 나온다. */
/*
 * 지금 그 팀의 글에 들어와 있는 사람의 얼굴. 상태 글자 앞에 선다.
 *
 * 얼굴만 둔다. 초록 점이나 깜빡임으로 "접속 중" 을 꾸미지 않는다 - 얼굴이 있으면
 * 들어와 있는 것이고, 없으면 없는 것이다. 겹친 자리는 바닥 색의 테로 가른다.
 */
export const Here = styled.span`
  flex: none;
  display: inline-flex;
  align-items: center;
  ${fade()}

  /* 살짝만 겹친다. 더 겹치면 사진이 없는 사람의 첫 글자가 옆 얼굴에 잘린다. */
  > span + span {
    margin-left: -3px;
  }
  > span {
    box-shadow: 0 0 0 2px var(--paper);
  }
  > small {
    margin-left: 5px;
    font-size: 12.5px;
    font-weight: 650;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }
`;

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

export const Note = styled.p`
  margin-top: 16px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--ink-3);
  word-break: keep-all;
`;

/* ─── 일정 (옆 줄) ────────────────────────────────────────────────────── */

export const Rail = styled.aside`
  margin-top: 48px;

  ${WIDE} {
    position: sticky;
    /* 떠 있는 내비게이션 아래. */
    top: 108px;
    margin-top: 30px;
    ${rise(140)}
  }
`;

/*
 * 일정의 머리. 넓은 화면에서는 줄을 긋지 않는다 - 옆에 선 것만으로 본문과
 * 갈린다. 좁은 화면에서는 본문 아래의 한 구역이라 다른 구역과 같은 줄을 긋는다.
 */
export const RailHead = styled.h2`
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-3);

  span {
    margin-left: 8px;
    font-weight: 450;
  }

  ${WIDE} {
    padding: 0 12px 10px;
  }
  ${NARROW} {
    padding-bottom: 12px;
    border-bottom: 1px solid var(--line-strong);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--ink);

    span {
      font-size: 14px;
      color: var(--ink-3);
    }
  }
`;

export const RailList = styled.ol`
  list-style: none;
`;

/*
 * 일정 한 줄. 세 가지 무게가 있다.
 *   보고 있는 회차   눌린 면 위의 잉크 글자
 *   갈 수 있는 회차  진한 회색. 올리면 반응한다
 *   아직 닫힌 회차   옅은 회색. 누를 수 없고 날짜만 말한다
 */
export const RailItem = styled.a<{ $tone: "on" | "open" | "closed" }>`
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr);
  align-items: baseline;
  column-gap: 4px;
  padding: 9px 12px 10px;
  color: ${(p) =>
    p.$tone === "on" ? "var(--ink)" : p.$tone === "open" ? "var(--ink-2)" : "var(--ink-3)"};
  background: ${(p) => (p.$tone === "on" ? "var(--sunken)" : "transparent")};
  ${squircle(14)}

  &[href] {
    ${rowHover}
  }
  &[href]:active {
    opacity: 0.7;
  }
  @media (hover: hover) {
    &[href]:hover {
      color: var(--ink);
    }
  }

  ${NARROW} {
    grid-template-columns: 76px minmax(0, 1fr);
    align-items: center;
    min-height: 56px;
    padding: 8px 12px;
    margin: 0 -12px;
  }
`;

export const RailDate = styled.span`
  ${posterLatin}
  font-variation-settings: "wdth" 75;
  font-weight: 700;
  font-size: 19px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;

  ${NARROW} {
    font-size: 21px;
  }
`;

export const RailText = styled.span`
  min-width: 0;
  font-size: 13.5px;
  line-height: 1.45;

  b {
    font-weight: 700;
    margin-right: 6px;
  }
  small {
    display: block;
    font-size: 13px;
    font-weight: 450;
    word-break: keep-all;
  }

  ${NARROW} {
    font-size: 15px;

    small {
      font-size: 13.5px;
    }
  }
`;

/*
 * 아직 열리지 않은 회차들. 넓은 화면에서는 늘 보이고, 좁은 화면에서는 한 줄로
 * 접혀 있다가 누르면 펼쳐진다. 갈 곳이 아닌 것이 화면을 길게 차지하지 않게.
 */
export const Later = styled.div`
  ${NARROW} {
    display: none;

    &[data-open] {
      display: block;
      ${fade()}
    }
  }
`;

export const LaterToggle = styled.button`
  display: none;

  ${NARROW} {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    font-size: 14.5px;
    color: var(--ink-2);
    text-align: left;
    border-bottom: 1px solid var(--line);
    ${press}

    svg {
      flex: none;
      color: var(--ink-3);
      transition: transform ${DUR.pop}ms ${EASE};
    }
    &[aria-expanded="true"] svg {
      transform: rotate(180deg);
    }
  }
`;
