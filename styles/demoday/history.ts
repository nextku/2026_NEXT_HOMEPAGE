import styled, { css, keyframes } from "styled-components";

import { EASE, EASE_SHEET, NARROW, WIDE, float, poster, posterLatin, squircle } from "./base";
import { fade as fadeIn, press, stagger } from "./motion";

/*
 * 버전 기록의 조판.
 *
 * 기록은 글 옆에 놓인다. 처음에는 화면 전체를 덮는 층이었는데, 기록을 보려고
 * 쓰던 글을 떠나야 했다(2026-12-02). 지금은 목록이 오른쪽에 서고, 고른 버전이
 * 글의 자리에 대신 들어온다.
 *
 * 폭에 따라 목록이 놓이는 방식이 셋이다.
 *   1180px 부터   오른쪽 끝에 붙어 선다. 글은 그만큼 왼쪽으로 물러난다.
 *   840~1179px    오른쪽에서 글 위로 미끄러져 나온다. 버전을 고르면 접힌다.
 *   840px 아래    아래에서 올라오는 시트. 버전을 고르면 접힌다.
 */

/** 목록이 글 옆에 나란히 서는 폭. 평가 화면의 채점 칸이 옆에 서는 폭과 같다. */
export const DOCK = "@media (min-width: 1180px)";
export const FLOAT = "@media (max-width: 1179.98px)";

/** 오른쪽 끝에 선 목록의 폭. 글이 물러나는 폭도 이 값이다. */
export const PANEL_WIDTH = 352;

const slide = keyframes`
  from { transform: translateX(28px); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
`;

const over = keyframes`
  from { transform: translateX(100%); }
  to   { transform: translateX(0); }
`;

const rise = keyframes`
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
`;

const fade = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

/* ─── 글이 물러나는 자리 ──────────────────────────────────────────────── */

/*
 * 목록이 오른쪽 끝에 서 있는 동안 글을 왼쪽으로 물린다. 안쪽 여백으로 한다 -
 * transform 으로 옮기면 그 안의 떠 있는 막대(fixed)가 화면이 아니라 이 칸을
 * 기준으로 잡혀 글과 함께 흘러간다.
 */
export const Shift = styled.div<{ $on: boolean }>`
  ${DOCK} {
    padding-right: ${(p) => (p.$on ? PANEL_WIDTH : 0)}px;
  }
`;

/* ─── 목록 ────────────────────────────────────────────────────────────── */

/* 좁은 폭에서 목록 뒤에 까는 옅은 막. 뒤의 글이 읽히는 정도로만 가린다. */
export const Scrim = styled.div<{ $shown: boolean }>`
  display: none;

  ${FLOAT} {
    display: ${(p) => (p.$shown ? "block" : "none")};
    position: fixed;
    inset: 0;
    z-index: 79;
    background: rgba(0, 0, 0, 0.22);
    animation: ${fade} 240ms ${EASE} both;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/*
 * 목록이 담기는 면. 흰 면이고 유리를 쓰지 않는다(글라스는 내비게이션과 편집
 * 도구에만).
 *
 * $slot: 평가 화면처럼 오른쪽에 이미 칸이 있는 화면에서는 그 칸에 들어가 선다.
 * 그렇지 않으면 화면 오른쪽 끝에 붙는다. 좁은 폭에서는 둘 다 같다.
 */
export const Sheet = styled.aside<{ $slot: boolean; $shown: boolean }>`
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--sheet);
  color: var(--ink);
  outline: none;

  ${DOCK} {
    animation: ${slide} 240ms ${EASE} both;

    ${(p) =>
      p.$slot
        ? css`
            position: sticky;
            /* 떠 있는 내비게이션 아래에 선다. 채점 칸과 같은 자리다. */
            top: 96px;
            margin-top: 22px;
            max-height: calc(100vh - 120px);
            ${squircle(28)}
          `
        : css`
            position: fixed;
            z-index: 80;
            top: 0;
            right: 0;
            bottom: 0;
            width: ${PANEL_WIDTH}px;
            /* 안쪽(글 쪽) 모서리만 둥글다. 바깥쪽은 화면 끝에 붙어 있다. */
            border-radius: 28px 0 0 28px;

            @supports (corner-shape: squircle) {
              corner-shape: squircle;
              border-radius: 39px 0 0 39px;
            }
          `}
  }

  ${FLOAT} {
    display: ${(p) => (p.$shown ? "flex" : "none")};
    position: fixed;
    z-index: 80;
    ${float}
  }

  /* 840~1179px: 오른쪽에서 글 위로. */
  @media (min-width: 840px) and (max-width: 1179.98px) {
    top: 0;
    right: 0;
    bottom: 0;
    width: min(360px, 86vw);
    border-radius: 28px 0 0 28px;
    animation: ${over} 240ms ${EASE} both;

    @supports (corner-shape: squircle) {
      corner-shape: squircle;
      border-radius: 39px 0 0 39px;
    }
  }

  /* 840px 아래: 아래에서 올라오는 시트. */
  ${NARROW} {
    left: 0;
    right: 0;
    bottom: 0;
    max-height: 84dvh;
    border-radius: 26px 26px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
    animation: ${rise} 500ms ${EASE_SHEET} both;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/*
 * div 다. header 로 두면 뼈대가 그 자식들을 올리면서 transform 을 쥐고 있어서,
 * 닫는 단추의 눌리는 반응이 듣지 않는다. 이 면은 통째로 미끄러져 들어온다.
 */
export const SheetHead = styled.div`
  flex: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 12px;
  padding: 22px 16px 14px 24px;

  h2 {
    ${poster}
    font-size: 23px;
    letter-spacing: -0.035em;
  }
  p {
    grid-column: 1 / -1;
    margin-top: 6px;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--ink-3);
  }
  p strong {
    font-weight: 700;
    color: var(--stamp);
  }

  ${NARROW} {
    padding: 18px 12px 10px 22px;
  }
`;

export const CloseButton = styled.button`
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--sunken);
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.95);
  }

  ${NARROW} {
    width: 48px;
    height: 48px;
  }
`;

export const List = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 12px 28px;
`;

/* 버전 줄의 묶음. 목록이 처음 올 때 위에서부터 차례로 올라온다. 버전을 고를 때는 움직이지 않는다. */
export const Rows = styled.div`
  ${stagger(36, 60)}
`;

export const Day = styled.p`
  padding: 18px 12px 8px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-3);
`;

/*
 * 얼굴이 설 자리에 사람이 아닌 것("지금 글", "마감 시점")이 올 때의 타일.
 * 색을 쓰지 않는다 - 색 타일은 사람의 것이다. 어느 바탕(종이, 올린 줄, 고른 줄) 위에서도
 * 보이도록 반투명한 회색을 쓴다.
 */
export const Mark = styled.span<{ $size?: number }>`
  flex: none;
  display: grid;
  place-items: center;
  width: ${(p) => p.$size ?? 34}px;
  height: ${(p) => p.$size ?? 34}px;
  background: rgba(128, 128, 128, 0.18);
  color: inherit;
  ${(p) => squircle(Math.round((p.$size ?? 34) * 0.27))}
`;

/*
 * 버전 한 줄. 왼쪽에 누가(얼굴), 가운데에 이름과 무엇을 했는지, 오른쪽 끝에 시각.
 * 전에는 시각이 가장 컸다. 이 목록에서 찾는 것은 "누가 언제 고쳤나" 라서 사람을
 * 앞에 세우고 시각은 끝으로 보냈다(2026-12-07).
 *
 * 고른 버전은 잉크 면이 된다. 회차 탭과 같은 규칙이다. 옆에 색 막대를 세우지 않는다.
 */
export const Item = styled.button<{ $on: boolean }>`
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 12px;
  width: 100%;
  min-height: 60px;
  padding: 10px 14px 10px 12px;
  text-align: left;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "transparent")};
  ${squircle(16)}
  ${press}

  b {
    display: block;
    overflow: hidden;
    font-size: 15px;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* 무엇을 했는지. 낱말 사이는 점 대신 간격으로 가른다. "마감 뒤" 만 색을 받는다. */
  small {
    display: flex;
    flex-wrap: wrap;
    column-gap: 8px;
    margin-top: 3px;
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
  }
  small > span {
    opacity: 0.72;
  }
  small > em {
    font-style: normal;
    font-weight: 700;
    color: ${(p) => (p.$on ? "var(--field)" : "var(--stamp)")};
  }
  time {
    ${posterLatin}
    font-variation-settings: "wdth" 75;
    font-weight: 700;
    font-size: 16px;
    line-height: 1;
    opacity: 0.72;
  }

  @media (hover: hover) {
    &:hover {
      background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
    }
  }
`;

export const Foot = styled.p`
  padding: 22px 12px 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Hint = styled.p`
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-3);
`;

/* ─── 고른 버전 ───────────────────────────────────────────────────────── */

/*
 * 고른 버전이 놓이는 자리. 버전을 옮길 때마다 옅은 데서 나타난다 - 글이 비슷한
 * 두 버전 사이를 오가면 바뀐 줄을 모르고 지나치기 쉽다. 자리 이동은 쓰지 않는다
 * (위에 붙어 있는 줄이 이 안에 있다).
 */
export const Stage = styled.article`
  ${fadeIn()}
`;

/*
 * 어느 버전을 보고 있는지 말하는 한 줄. 글을 내려 읽는 동안에도 위에 붙어 있다 -
 * 지금 글이 아니라 옛 버전을 보고 있다는 것을 잊으면 안 된다.
 */
export const Bar = styled.div`
  position: sticky;
  z-index: 5;
  top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0 -6px 18px;
  padding: 8px 8px 8px 16px;
  background: var(--sunken);
  font-size: 14px;
  line-height: 1.45;
  ${squircle(18)}

  ${WIDE} {
    /* 떠 있는 내비게이션(위 20px, 높이 50px) 아래에 붙는다. */
    top: 80px;
    margin: 0 0 22px;
    padding: 9px 9px 9px 18px;
  }

  > p {
    min-width: 0;
    color: var(--ink-3);
  }
  > p b {
    font-weight: 700;
    color: var(--ink);
    white-space: nowrap;
  }

  /* 단추 묶음. 마지막 것만 고른다 - 왼쪽 묶음(BarWho)도 div 라서 "> div" 로 잡으면 줄어들지 못한다. */
  > div:last-child {
    flex: none;
    display: flex;
    gap: 4px;
  }
`;

/*
 * 윗줄의 왼쪽. 누구의 버전인지 얼굴과 이름으로 말하고, 언제 것인지가 뒤따른다.
 * 좁은 화면에서는 날짜 · 시각과 "마감 뒤" 만 남긴다. 단추 둘과 한 줄에 서야 해서
 * 얼굴이 들어갈 폭이 없다(360px 에서 넘친다). 얼굴과 이름은 바로 아래 글머리에 선다.
 */
export const BarWho = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;

  p {
    min-width: 0;
    overflow: hidden;
    color: var(--ink-3);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  b {
    font-weight: 700;
    color: var(--ink);
  }
  em {
    margin-left: 8px;
    font-style: normal;
    font-weight: 700;
    color: var(--stamp);
  }
  .face {
    flex: none;
    display: flex;
  }
  /* 위의 .face 보다 뒤에 둔다. 앞에 두면 display: flex 가 이 규칙을 덮는다. */
  .face,
  .who,
  .what {
    ${NARROW} {
      display: none;
    }
  }
  .when {
    ${WIDE} {
      font-weight: 500;
      color: var(--ink-3);
    }
  }
`;

const barButton = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 650;
  white-space: nowrap;
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 48px;
    padding: 0 13px;
  }
`;

/* 목록을 다시 여는 단추. 목록이 옆에 서 있는 폭에서는 필요 없다. */
export const BarQuiet = styled.button`
  ${barButton}
  color: var(--ink);

  @media (hover: hover) {
    &:hover {
      background: rgba(128, 128, 128, 0.18);
    }
  }

  ${DOCK} {
    display: none;
  }
`;

export const BarBack = styled.button`
  ${barButton}
  background: var(--ink);
  color: var(--paper);

  /* 좁은 화면에서는 줄인 말을 쓴다. */
  .long {
    ${NARROW} {
      display: none;
    }
  }
  .short {
    ${WIDE} {
      display: none;
    }
  }
`;

export const Caption = styled.p`
  margin-bottom: 20px;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-3);

  /* 좁은 화면에서만. 넓은 화면에서는 윗줄이 이미 말한 것이라 두 번 적지 않는다. */
  > .narrow {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    font-weight: 600;
    color: var(--ink);

    ${WIDE} {
      display: none;
    }
  }
`;

/*
 * 표시 읽는 법. 본문에 쓰는 것과 같은 모양을 한 번 보여준다 - 밑줄 친 면이 넣은 글,
 * 지운 줄이 뺀 글이다. 말로만 적으면 본문에서 다시 찾아 맞춰 봐야 한다.
 */
export const Legend = styled.span`
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  margin-left: 10px;
  font-size: 13.5px;
  white-space: nowrap;

  /* 좁은 화면에서는 문장 뒤에 붙지 못하고 줄이 넘어간다. 들여 쓰지 않고 제 줄에 세운다. */
  ${NARROW} {
    display: flex;
    margin: 6px 0 0;
  }

  ins {
    padding: 1px 4px;
    border-radius: 4px;
    background: rgba(247, 148, 30, 0.26);
    color: var(--ink);
    text-decoration: underline;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3px;
  }
  del {
    text-decoration: line-through;
    text-decoration-thickness: 1.5px;
  }
`;

export const Section = styled.section`
  padding: 22px 0 28px;
  border-top: 1px solid var(--line);

  h3 {
    display: grid;
    grid-template-columns: 40px 1fr;
    align-items: baseline;
    margin-bottom: 12px;
    font-size: 18px;
    font-weight: 750;
    letter-spacing: -0.025em;
  }
  h3 span {
    ${posterLatin}
    font-variation-settings: "wdth" 75;
    font-size: 20px;
    line-height: 1;
  }
`;

type Kind = "same" | "add" | "del" | "change";

/*
 * 바뀐 곳의 표시. 생긴 글자는 옅은 면 위에 밑줄, 없어진 글자는 지운 줄.
 * 초록·빨강을 쓰지 않는다 - 색을 구분하기 어려운 사람에게는 같은 색이고,
 * 이 화면의 다른 색 규칙과도 어긋난다. 모양(밑줄과 지운 줄)으로 가른다.
 */
export const Row = styled.p<{ $kind: Kind }>`
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  margin-top: 6px;
  font-size: 16px;
  line-height: 1.75;
  word-break: keep-all;
  overflow-wrap: break-word;
  color: ${(p) => (p.$kind === "del" ? "var(--ink-3)" : "var(--ink)")};

  i {
    font-style: normal;
    text-align: right;
    padding-right: 10px;
    color: var(--ink-3);
  }
  ins {
    padding: 1px 2px;
    border-radius: 4px;
    background: rgba(247, 148, 30, 0.26);
    text-decoration: underline;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3px;
  }
  del {
    color: var(--ink-3);
    text-decoration: line-through;
    text-decoration-thickness: 1.5px;
  }
`;

/* 사진 한 줄. 넣은 사진은 테두리로, 뺀 사진은 흐리게 - 글자의 밑줄·지운 줄과 같은 뜻이다. */
export const Shot = styled.div<{ $kind: Kind }>`
  display: grid;
  grid-template-columns: 40px auto 1fr;
  align-items: end;
  column-gap: 0;
  margin-top: 10px;

  i {
    font-style: normal;
  }
  button {
    display: block;
    padding: 0;
    cursor: zoom-in;
    opacity: ${(p) => (p.$kind === "del" ? 0.45 : 1)};
    outline: ${(p) => (p.$kind === "add" ? "2px solid rgba(247, 148, 30, 0.7)" : "none")};
    outline-offset: 3px;
    ${squircle(12)}
  }
  img {
    display: block;
    max-width: min(100%, 280px);
    max-height: 180px;
    ${squircle(12)}
  }
  small {
    margin-left: 12px;
    padding-bottom: 4px;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink-3);
  }
`;
