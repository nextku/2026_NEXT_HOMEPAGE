import styled, { css, keyframes } from "styled-components";

import Glass from "components/demoday/Glass";

import { EASE, NARROW, WIDE, float, poster, posterLatin, squircle } from "./base";
import { fade, press } from "./motion";

/**
 * 트래커 한 장의 조판.
 *
 * 허브는 색면이지만 글을 쓰는 화면은 조용해야 한다. 면을 쓰지 않고 굵은 줄
 * 하나와 여백으로만 다섯 항목을 나눈다(DESIGN.md 5). 쓰는 화면과 읽는 화면이
 * 같은 조판을 쓴다 - 낸 글이 쓰던 모습과 달라지면 다시 확인하게 된다.
 */

export const Page = styled.div`
  /* 도장이 이 면의 오른쪽 위 구석을 기준으로 선다(StampAt). */
  position: relative;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 18px 22px 0;

  ${WIDE} {
    padding: 108px 24px 0;
  }
`;

export const Back = styled.a`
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
  transition: background-color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }
`;

export const Head = styled.header`
  margin-top: 14px;
  padding-bottom: 30px;

  ${WIDE} {
    margin-top: 22px;
    padding-bottom: 44px;
  }
`;

export const Kicker = styled.p`
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink-2);
`;

/*
 * 누구의 글인가. 팀 로고와 팀 이름이고, 누르면 그 팀의 소개로 간다.
 * 제목("N회차 위클리 트래커")은 여섯 팀이 같아서, 이 줄이 글을 가른다.
 */
export const TeamKicker = styled.p<{ $stamped?: boolean }>`
  display: flex;
  min-width: 0;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink-2);

  a {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    min-height: 24px;
    color: inherit;
    transition: color 120ms ${EASE};
  }
  a > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-decoration: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
    transition: text-decoration-color 120ms ${EASE};
  }
  @media (hover: hover) {
    a:hover {
      color: var(--ink);
    }
    a:hover > span:last-child {
      text-decoration-color: currentColor;
    }
  }

  /* 좁은 화면에서는 도장이 이 줄의 오른쪽 끝 위에 선다. 긴 팀 이름이 그 밑으로 들어가지 않게 한다. */
  ${NARROW} {
    padding-right: ${(p) => (p.$stamped ? 92 : 0)}px;
  }
`;

export const Title = styled.h1`
  ${poster}
  margin-top: 8px;
  font-size: 34px;
  line-height: 1.16;
  letter-spacing: -0.04em;

  ${WIDE} {
    font-size: 48px;
  }
`;

export const Meta = styled.p`
  margin-top: 14px;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-3);

  strong {
    font-weight: 650;
    color: var(--ink);
  }
`;

/*
 * 머리의 사실 줄: 팀원 · 제출 · 마감.
 *
 * 처음에는 회색 글 한 줄이었다("제출 12월 6일 23:41 · 마감 12월 6일 23:59"). 읽어야
 * 찾을 수 있어서, 표지의 사실 줄처럼 이름표와 값으로 갈랐다(DESIGN.md 4). 면도
 * 줄도 두르지 않는다. 값이 놓이는 자리가 늘 같아서 여섯 팀을 넘겨 볼 때 눈이
 * 같은 곳으로 간다.
 *
 * 넓은 화면에서는 옆으로 늘어서고, 좁은 화면에서는 이름표가 왼쪽에 서는 표가 된다.
 */
export const Facts = styled.dl`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 40px;
  margin-top: 22px;

  ${NARROW} {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 10px 18px;
    margin-top: 18px;
  }

  /* 바로 아래의 안내 한 줄(읽기 전용). 사실 줄에 붙어 보이지 않게 한 칸 띈다. */
  & + p {
    margin-top: 18px;
  }
`;

export const Fact = styled.div`
  min-width: 0;

  dt {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--ink-3);
  }
  dd {
    display: flex;
    align-items: center;
    min-height: 24px;
    margin-top: 7px;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }
  /* 값에 덧붙는 말(남은 시간). 값보다 한 단계 옅다. */
  dd small {
    margin-left: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink-3);
  }

  ${NARROW} {
    display: contents;

    dt {
      /* 값의 첫 줄(얼굴 24px)과 가운데가 맞는다. */
      line-height: 24px;
    }
    dd {
      margin-top: 0;
    }
  }
`;

/* 팀원의 얼굴과 이름. 넘치면 다음 줄로 내려간다. */
export const People = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
`;

/*
 * 도장의 자리: 글머리의 오른쪽 위 구석.
 *
 * 처음에는 머리 아래쪽 오른편(마감 줄 옆)에 띄웠다. 좁은 화면에서 마감 시각을
 * 덮었고, 사실 줄이 옆으로 늘어서면서 넓은 화면에서도 겹치게 되었다. 서류에
 * 접수 도장을 찍는 자리는 오른쪽 위다. 넓은 화면에서는 제목 옆에, 좁은 화면에서는
 * 뒤로 가기 줄의 높이에 선다. 자리를 차지하지 않는다(글이 밀리지 않는다).
 */
export const StampAt = styled.div`
  position: absolute;
  z-index: 1;
  top: 12px;
  right: 18px;
  pointer-events: none;
  /* 좁은 화면에서는 조금 작게. 도장 자신의 움직임(찍힘)은 안쪽 요소가 한다. */
  transform: scale(0.88);
  transform-origin: top right;

  ${WIDE} {
    top: 162px;
    right: 24px;
    transform: none;
  }
`;

export const MetaActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
`;

/* 머리 아래의 보조 동작. 주된 동작(제출)은 아래 막대에 있으므로 여기는 조용하게 둔다. */
export const MetaButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 14px 0 12px;
  border-radius: 999px;
  background: var(--sunken);
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  transition: transform 120ms ${EASE};

  em {
    margin-left: 4px;
    font-style: normal;
    font-weight: 700;
    color: var(--stamp);
  }
  &:active {
    transform: scale(0.97);
  }

  /* 손가락으로 누르는 화면에서는 48px(DESIGN.md 11). */
  ${NARROW} {
    height: 48px;
    padding: 0 16px 0 14px;
    font-size: 15px;
  }
`;

/*
 * 항목 사이의 줄은 가늘고 옅게. 굵은 줄을 썼더니 글보다 줄이 먼저 보였다.
 * 항목을 가르는 일은 번호와 여백이 하고, 줄은 그 자리를 짚어 주기만 한다.
 */
export const Section = styled.section`
  padding: 24px 0 30px;
  border-top: 1px solid var(--line);

  ${WIDE} {
    padding: 30px 0 40px;
  }
`;

export const SectionHead = styled.h2`
  display: grid;
  grid-template-columns: 44px 1fr;
  align-items: baseline;
  margin-bottom: 14px;
  font-size: 19px;
  font-weight: 750;
  letter-spacing: -0.025em;

  span {
    ${posterLatin}
    font-variation-settings: "wdth" 75;
    font-size: 21px;
    line-height: 1;
  }

  ${WIDE} {
    font-size: 21px;
  }
`;

/*
 * 쓰는 화면의 항목 제목 줄. 오른쪽 끝에 지금 이 항목에 커서를 둔 사람의 얼굴이 선다.
 * 줄의 높이를 얼굴보다 크게 잡아 둔다 - 얼굴이 나타나고 사라질 때 글이 밀리면 안 된다.
 */
export const SectionTop = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 30px;
  margin-bottom: 14px;

  > h2 {
    flex: 1;
    min-width: 0;
    margin-bottom: 0;
  }
`;

export const SectionFaces = styled.div`
  flex: none;
  display: flex;
  gap: 5px;
  ${fade()}
`;

/* 글이 놓이는 자리. 번호 칸만큼 들여 제목의 글자 시작선에 맞춘다. */
export const Sheet = styled.div`
  ${WIDE} {
    padding-left: 44px;
  }
`;

/* ─── 글 ──────────────────────────────────────────────────────────────── */

const fadeLabel = keyframes`
  0%, 78% { opacity: 1; }
  100%    { opacity: 0; }
`;

const uploading = keyframes`
  from { transform: translateX(-100%); }
  to   { transform: translateX(250%); }
`;

export const docStyles = css`
  .ProseMirror {
    min-height: 3.4em;
    outline: none;
    font-size: 16px;
    line-height: 1.75;
    letter-spacing: -0.008em;
    word-break: keep-all;
    overflow-wrap: break-word;
    color: var(--ink);
  }
  .ProseMirror > * + * {
    margin-top: 0.62em;
  }

  /*
     제목 세 단계(#, ##, ###). 크기와 굵기를 함께 줄여 한눈에 구분되게 한다.
     처음에는 # 과 ## 을 같은 크기로 그렸는데, 쳐 보면 둘이 똑같아 보였다.
     가장 큰 것도 항목 제목(01 이번 주의 실행과 결정)을 넘지 않는다.

     위 여백은 한 줄보다 작게 둔다. "# " 을 치는 순간 그 줄이 제목으로 바뀌는데,
     여백이 한 줄만큼이면 빈 줄이 하나 끼어든 것처럼 보인다.
  */
  .ProseMirror h1 {
    margin-top: 0.95em;
    font-size: 22px;
    font-weight: 800;
    line-height: 1.35;
    letter-spacing: -0.03em;
  }
  .ProseMirror h2 {
    margin-top: 0.9em;
    font-size: 19px;
    font-weight: 750;
    line-height: 1.4;
    letter-spacing: -0.025em;
  }
  .ProseMirror h3 {
    margin-top: 0.85em;
    font-size: 16.5px;
    font-weight: 700;
    line-height: 1.5;
    letter-spacing: -0.015em;
  }
  /* 제목 바로 아래의 글은 제목에 붙인다. 제목이 위쪽 글이 아니라 아래쪽 글의 것으로 읽히게. */
  .ProseMirror :is(h1, h2, h3) + * {
    margin-top: 0.36em;
  }
  .ProseMirror > :first-child {
    margin-top: 0;
  }

  .ProseMirror ul,
  .ProseMirror ol {
    padding-left: 1.35em;
  }
  .ProseMirror li > p {
    margin: 0;
  }
  .ProseMirror li + li {
    margin-top: 0.2em;
  }
  .ProseMirror ul > li::marker {
    color: var(--ink-3);
  }
  .ProseMirror ol > li::marker {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    color: var(--ink-2);
  }

  /* 체크 목록. 브라우저의 체크 상자는 크기도 색도 제각각이라 직접 그린다. */
  .ProseMirror ul[data-type="taskList"] {
    padding-left: 0;
    list-style: none;
  }
  .ProseMirror ul[data-type="taskList"] > li {
    display: grid;
    grid-template-columns: 28px 1fr;
    align-items: start;
  }
  .ProseMirror ul[data-type="taskList"] label {
    display: inline-flex;
    height: 1.75em;
    align-items: center;
  }
  .ProseMirror ul[data-type="taskList"] input[type="checkbox"] {
    appearance: none;
    width: 19px;
    height: 19px;
    margin: 0;
    border: 1.5px solid var(--line-strong);
    border-radius: 6px;
    background: var(--sheet) center / 13px no-repeat;
    cursor: pointer;
    transition: background-color 120ms ${EASE}, border-color 120ms ${EASE};
  }
  .ProseMirror ul[data-type="taskList"] input[type="checkbox"]:checked {
    border-color: var(--ink);
    background-color: var(--ink);
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23808080' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><path d='M3.5 8.4l3 3 6-6.6' stroke='white'/></svg>");
  }
  .ProseMirror ul[data-type="taskList"] li[data-checked="true"] > div {
    color: var(--ink-3);
    text-decoration: line-through;
    text-decoration-color: var(--line-strong);
  }

  .ProseMirror blockquote {
    padding: 12px 18px;
    background: var(--sunken);
    color: var(--ink-2);
    ${squircle(14)}
  }

  .ProseMirror code {
    padding: 0.14em 0.4em;
    border-radius: 6px;
    background: var(--sunken);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.88em;
    letter-spacing: 0;
  }
  .ProseMirror pre {
    padding: 14px 18px;
    overflow-x: auto;
    background: var(--sunken);
    line-height: 1.6;
    ${squircle(14)}
  }
  .ProseMirror pre code {
    padding: 0;
    background: none;
    font-size: 14px;
  }

  /*
     구분선. 선 위아래의 빈자리를 바깥 여백이 아니라 안쪽 채움으로 준다. 보이는
     모습은 같지만 구분선의 상자가 선 둘레까지 넓어져서, 마우스를 선 근처에만
     가져가도 블록 손잡이가 이 구분선을 잡는다(1px 짜리 선을 정확히 짚지 않아도).
  */
  .ProseMirror hr {
    box-sizing: content-box;
    height: 1px;
    margin: 0.5em 0;
    padding: 0.9em 0 0.78em;
    border: 0;
    background: var(--line);
    background-clip: content-box;
  }
  .ProseMirror hr.ProseMirror-selectednode {
    background-color: var(--ink);
  }

  .ProseMirror a {
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
  }

  .ProseMirror img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 0.4em 0;
    ${squircle(14)}
  }
  .ProseMirror img.ProseMirror-selectednode {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
  }

  .ProseMirror strong {
    font-weight: 700;
  }

  /*
   * 표. 바깥 칸(tableWrapper)이 넘치는 것을 가둔다 - 열이 많으면 표만 옆으로
   * 넘어가고 화면은 넘어가지 않는다. 칸마다 최소 너비가 있어서 좁은 화면에서
   * 글자가 한 자씩 세로로 서지 않는다.
   */
  .ProseMirror .tableWrapper {
    margin: 0.9em 0;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
  }
  .ProseMirror table {
    width: 100%;
    border-collapse: collapse;
    table-layout: auto;
    font-size: 15px;
    line-height: 1.6;
    /* 숫자가 세로로 놓였을 때 자릿수가 맞게. */
    font-variant-numeric: tabular-nums;
  }
  .ProseMirror th,
  .ProseMirror td {
    position: relative;
    min-width: 88px;
    padding: 9px 12px;
    border: 1px solid var(--line);
    text-align: left;
    vertical-align: top;
  }
  .ProseMirror th {
    background: var(--sunken);
    border-bottom-color: var(--line-strong);
    font-weight: 650;
  }
  .ProseMirror th > *,
  .ProseMirror td > * {
    margin: 0;
  }
  .ProseMirror th > * + *,
  .ProseMirror td > * + * {
    margin-top: 0.35em;
  }
  /* 여러 칸을 끌어 고른 표시. 색을 쓰지 않고 면을 한 겹 덮는다. */
  .ProseMirror .selectedCell::after {
    content: "";
    position: absolute;
    inset: 0;
    background: rgba(128, 128, 128, 0.22);
    pointer-events: none;
  }
  /* 표 앞뒤의 빈자리에 서는 커서. 기본은 검정이라 어두운 바탕에서 안 보인다. */
  .ProseMirror-gapcursor:after {
    border-top-color: var(--ink);
  }

  /* 파일이나 글을 끌어 놓을 때 놓일 자리에 서는 줄(색은 글자색을 따른다). */
  .dd-dropcursor {
    border-radius: 2px;
  }
  /* 블록을 끄는 동안에는 놓일 자리를 우리가 그린다(DropLine). 겹치지 않게 숨긴다. */
  [data-dd-block-drag] & .dd-dropcursor {
    display: none;
  }

  /* 빈 항목의 안내 글. */
  .ProseMirror p.is-editor-empty:first-child::before {
    content: attr(data-placeholder);
    float: left;
    height: 0;
    color: var(--ink-3);
    pointer-events: none;
  }

  /*
   * 함께 쓰는 사람의 커서. 이름표는 움직인 직후에만 보이고 3초 뒤에 흐려진다.
   * 내내 떠 있으면 남의 이름이 내가 읽는 글자를 가린다. 커서에 손을 올리면
   * 다시 보인다.
   */
  /* 올리는 중인 사진·파일의 자리. 문서에는 없고 이 화면에만 그려진다. */
  .dd-uploading {
    position: relative;
    display: block;
    width: fit-content;
    max-width: 100%;
    min-width: 220px;
    margin: 0.5em 0;
    overflow: hidden;
    background: var(--sunken);
    ${squircle(14)}
  }
  .dd-uploading img {
    display: block;
    max-width: 100%;
    max-height: 420px;
    margin: 0;
    opacity: 0.45;
    border-radius: 0;
  }
  .dd-uploading span {
    display: block;
    padding: 12px 16px 14px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
  }
  .dd-uploading img + span {
    position: absolute;
    left: 10px;
    bottom: 12px;
    padding: 6px 12px;
    border-radius: 999px;
    background: var(--sheet);
    color: var(--ink);
  }
  /* 얼마나 올라갔는지는 알 수 없어서 흐르는 줄로만 "하는 중" 임을 알린다. */
  .dd-uploading i {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 40%;
    height: 3px;
    background: var(--ink);
    animation: ${uploading} 1.1s linear infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    .dd-uploading i {
      width: 100%;
      animation: none;
      opacity: 0.4;
    }
  }

  .dd-caret {
    position: relative;
    margin: 0 -1px;
    border-left: 2px solid currentColor;
    pointer-events: none;
    word-break: normal;
  }
  .dd-caret-name {
    position: absolute;
    left: -2px;
    bottom: 100%;
    padding: 2px 7px 2px 6px;
    border-radius: 7px 7px 7px 0;
    background: currentColor;
    font-family: var(--f-ui);
    font-size: 11.5px;
    font-weight: 650;
    line-height: 1.5;
    letter-spacing: 0;
    white-space: nowrap;
    user-select: none;
    animation: ${fadeLabel} 3s linear forwards;
  }
  .dd-caret-name > span {
    color: #fff;
  }
`;

export const Doc = styled.div<{ $readonly?: boolean; $dropping?: boolean }>`
  /* 표 손잡이와 블록 메뉴가 이 칸을 기준으로 놓인다. */
  position: relative;
  ${docStyles}

  /*
     쓰는 화면에서는 편집기를 왼쪽 빈자리까지 넓힌다(글의 자리는 그대로다).
     블록 손잡이가 그 빈자리에 서는데, 마우스가 글에서 손잡이로 건너가는 동안
     편집기를 벗어나면 손잡이가 사라진다. 빈자리도 편집기 안이면 사라지지 않고,
     빈자리에 마우스를 두기만 해도 그 높이의 블록을 잡는다.
  */
  &[data-editing] .ProseMirror {
    margin-left: -22px;
    padding-left: 22px;
  }

  /*
     서식 막대와 표 막대는 이 항목에서 쓰고 있을 때만 보인다. 막대의 단추는 눌러도
     커서가 편집기를 떠나지 않게 해 두었는데, 라이브러리는 그 뒤에 다른 항목으로
     옮겨 가도 막대를 거두지 않는다(한 번은 "막대를 누르느라 떠난 것" 으로 친다).
     그러면 두 항목에 막대가 하나씩 떠 있게 된다. 이 항목 밖으로 나가면 숨긴다.
     막대들은 이 칸의 바로 아래에 붙는다(블록 손잡이는 더 안쪽이라 걸리지 않는다).
  */
  &[data-editing]:not(:focus-within) > [data-tippy-root] {
    visibility: hidden !important;
    pointer-events: none;
  }
  ${WIDE} {
    &[data-editing] .ProseMirror {
      margin-left: -30px;
      padding-left: 30px;
    }
  }

  /* 파일을 끌고 올라오면 놓을 수 있는 자리임을 보여준다. */
  ${(p) =>
    p.$dropping &&
    css`
      outline: 2px dashed var(--line-strong);
      outline-offset: 10px;
      ${squircle(14)}
    `}

  ${(p) =>
    p.$readonly &&
    css`
      .ProseMirror {
        min-height: 0;
      }
      /* 읽는 화면의 사진은 누르면 크게 열린다. */
      .ProseMirror img[src] {
        cursor: zoom-in;
      }
    `}
`;

/*
 * 항목 아래의 넣기 줄. 사진을 넣을 수 있다는 것을 '/' 를 쳐 봐야 아는 것은
 * 불친절하다. 늘 보이되 글보다 조용하게 둔다.
 */
export const InsertRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin: 14px 0 0 -10px;

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 12px 0 10px;
    border-radius: 999px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
    transition: background-color 120ms ${EASE}, color 120ms ${EASE};
  }
  @media (hover: hover) {
    button:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }
  span {
    margin-left: 8px;
    font-size: 13px;
    color: var(--ink-3);
  }

  ${NARROW} {
    button {
      height: 40px;
    }
    span {
      display: none;
    }
  }
`;

export const Empty = styled.p`
  font-size: 15.5px;
  color: var(--ink-3);
`;

/* ─── 선택 막대 · '/' 목록 ────────────────────────────────────────────── */

export const Bubble = styled(Glass)`
  display: flex;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
`;

/*
 * 단추의 이름표. 그림만 있는 단추에 손을 올리면 그 위에 이름이 뜬다.
 * 브라우저의 title 은 쓰지 않는다 - 늦게 뜨고, 생김새가 기기마다 다르고,
 * 자판으로 옮겨 다닐 때는 뜨지 않는다.
 */
const tip = css`
  position: relative;

  [role="tooltip"] {
    position: absolute;
    z-index: 1;
    left: 50%;
    bottom: calc(100% + 9px);
    transform: translate(-50%, 3px);
    padding: 5px 9px;
    border-radius: 9px;
    background: var(--ink);
    color: var(--paper);
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: 0;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition: opacity 120ms ${EASE}, transform 160ms ${EASE};
  }
  @media (hover: hover) {
    &:hover [role="tooltip"],
    &:focus-visible [role="tooltip"] {
      opacity: 1;
      transform: translate(-50%, 0);
      transition-delay: 220ms;
    }
  }
`;

export const BubbleTool = styled.button<{ $on: boolean }>`
  ${tip}
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "transparent")};
  transition: background-color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: ${(p) => (p.$on ? "var(--ink)" : "rgba(128,128,128,.18)")};
    }
  }
  /* 손을 올릴 수 없는 화면에서는 이름표가 뜰 일이 없다. */
  @media (hover: none) {
    [role="tooltip"] {
      display: none;
    }
  }
`;

/*
 * 표 도구. 무엇을 골랐느냐에 따라 단추가 달라진다(TableControls).
 *
 * 마우스가 있는 넓은 화면에서는 가두지 않는다 - 그림 단추의 이름표가 막대 밖으로
 * 나와야 한다. 좁은 화면과 손가락으로 쓰는 화면에서는 단추에 이름을 적어 두므로
 * 막대가 길어진다. 그때는 옆으로 넘긴다.
 */
export const TableBar = styled(Glass)`
  display: flex;
  align-items: center;
  gap: 2px;
  max-width: calc(100vw - 24px);
  padding: 4px;
  border-radius: 999px;

  @media (hover: none), (max-width: 839.98px) {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    touch-action: pan-x;
    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

/* 표 막대의 그림 단추. 넓은 화면에서는 그림만, 좁은 화면에서는 그림과 이름. */
export const BubbleIcon = styled.button`
  ${tip}
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 34px;
  height: 34px;
  border-radius: 999px;
  color: var(--ink);
  transition: background-color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: rgba(128, 128, 128, 0.18);
    }
  }

  @media (hover: none), (max-width: 839.98px) {
    height: 40px;
    padding: 0 12px 0 10px;

    [role="tooltip"] {
      position: static;
      transform: none;
      padding: 0;
      background: none;
      color: inherit;
      font-size: 13.5px;
      opacity: 1;
      transition: none;
    }
    &:hover [role="tooltip"],
    &:focus-visible [role="tooltip"] {
      transform: none;
    }
  }
`;

/* 막대 안에서 더하는 것과 지우는 것 사이의 틈. 줄을 긋지 않고 띄우기만 한다. */
export const BubbleGap = styled.span`
  flex: none;
  width: 8px;
`;

export const BubbleText = styled.button<{ $danger?: boolean }>`
  flex: none;
  height: 34px;
  padding: 0 11px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  color: ${(p) => (p.$danger ? "var(--danger)" : "var(--ink)")};
  transition: background-color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: rgba(128, 128, 128, 0.18);
    }
  }

  ${NARROW} {
    height: 40px;
    padding: 0 12px;
    font-size: 13.5px;
  }
`;

/* ─── 표 손잡이 ───────────────────────────────────────────────────────── */

/*
 * 표 위에 얹는 한 겹. 문서 안에 그리지 않고 바깥에 따로 둔다(TableControls).
 * 이 겹 자체는 누를 수 없고, 안의 손잡이만 눌린다 - 글을 가리지 않는다.
 */
export const TableLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;

  > button,
  > [role="button"] {
    pointer-events: auto;
  }
`;

/*
 * 줄과 칸의 머리. 누르는 자리는 넉넉하고(18px, 손가락은 28px) 보이는 것은 가는
 * 막대 하나다. 고르면 먹색이 된다.
 */
export const TableHandle = styled.button<{ $kind: "col" | "row"; $on: boolean }>`
  position: absolute;
  padding: 0;
  cursor: pointer;
  touch-action: manipulation;

  i {
    position: absolute;
    border-radius: 999px;
    background: ${(p) => (p.$on ? "var(--ink)" : "rgba(128, 128, 128, 0.36)")};
    transition: background-color 120ms ${EASE};
    ${(p) =>
      p.$kind === "col"
        ? css`
            left: 3px;
            right: 3px;
            bottom: 3px;
            height: 5px;
          `
        : css`
            top: 3px;
            bottom: 3px;
            right: 3px;
            width: 5px;
          `}
  }

  @media (hover: hover) {
    &:hover i {
      background: ${(p) => (p.$on ? "var(--ink)" : "var(--ink-2)")};
    }
  }
  /* 초점 테두리는 누르는 자리가 아니라 보이는 막대에 두른다. */
  &&:focus-visible {
    outline: none;
  }
  &:focus-visible i {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }
`;

/* 표의 왼쪽 위 모서리. 표를 통째로 옮기는 손잡이와 그 메뉴가 놓인다. */
export const TableCorner = styled.div`
  position: absolute;
  pointer-events: auto;
  font-family: var(--f-ui);
`;

/* 표의 끝에 붙은 "+" 띠. 오른쪽 것은 칸을, 아래 것은 줄을 맨 끝에 더한다. */
export const TableStrip = styled.button<{ $kind: "col" | "row" }>`
  position: absolute;
  display: grid;
  place-items: center;
  padding: 0;
  color: var(--ink-3);
  cursor: pointer;
  touch-action: manipulation;
  transition: color 120ms ${EASE};

  /* 보이는 띠. 누르는 자리는 표에 붙어 있고, 띠는 표에서 3px 떨어져 보인다. */
  &::before {
    content: "";
    position: absolute;
    inset: ${(p) => (p.$kind === "col" ? "0 0 0 3px" : "3px 0 0 0")};
    border-radius: 7px;
    background: var(--sunken);
    transition: background-color 120ms ${EASE};
  }
  svg {
    position: relative;
    margin: ${(p) => (p.$kind === "col" ? "0 0 0 3px" : "3px 0 0 0")};
  }

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }
    &:hover::before {
      background: rgba(128, 128, 128, 0.3);
    }
  }
  /* 손가락으로는 띠보다 넓게 눌린다. 화면 밖으로는 넓히지 않는다. */
  @media (pointer: coarse) {
    &::after {
      content: "";
      position: absolute;
      inset: ${(p) => (p.$kind === "col" ? "0 0 0 -6px" : "-3px 0 -6px 0")};
    }
  }
`;

/*
 * 지우기 전에 보여주는 표시. 지우는 단추에 손을 올리면 사라질 줄, 칸, 또는 표
 * 전체에 빗금이 덮인다. 고른 표시(옅은 면)와 달라 보여야 해서 빗금을 쓴다.
 */
export const TableMarked = styled.div`
  position: absolute;
  pointer-events: none;
  outline: 2px solid var(--ink);
  outline-offset: -2px;
  background: repeating-linear-gradient(
    135deg,
    rgba(128, 128, 128, 0.34) 0 2px,
    rgba(128, 128, 128, 0.1) 2px 9px
  );
`;

/*
 * 옆으로 더 넘길 것이 있다는 표시. 스크롤 막대를 숨긴 사이트라, 표가 잘린 쪽
 * 가장자리를 바탕색으로 흐려서 "여기서 끝이 아니다" 를 알린다.
 */
export const TableFade = styled.div<{ $side: "left" | "right" }>`
  position: absolute;
  pointer-events: none;
  background: linear-gradient(
    ${(p) => (p.$side === "left" ? "to right" : "to left")},
    var(--paper),
    transparent
  );
`;

/* ─── 블록 손잡이 · 블록 메뉴 ─────────────────────────────────────────── */

/*
 * 블록 왼쪽의 손잡이. 끌면 블록이 옮겨지고, 누르면 메뉴가 열린다.
 * 단추(button)가 아니라 칸(div)이다 - 파이어폭스는 단추를 끌게 두지 않는다.
 */
export const Grip = styled.div<{ $on?: boolean }>`
  display: grid;
  place-items: center;
  width: 18px;
  height: 24px;
  border-radius: 6px;
  color: ${(p) => (p.$on ? "var(--ink)" : "var(--ink-3)")};
  background: ${(p) => (p.$on ? "rgba(128, 128, 128, 0.22)" : "transparent")};
  cursor: grab;
  user-select: none;
  touch-action: manipulation;
  transition: background-color 120ms ${EASE}, color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: rgba(128, 128, 128, 0.22);
      color: var(--ink);
    }
  }
  &:active {
    cursor: grabbing;
  }
  /* 손가락으로는 보이는 것보다 넓게 눌린다. */
  @media (pointer: coarse) {
    position: relative;
    &::after {
      content: "";
      position: absolute;
      inset: -6px -2px;
    }
  }
`;

/* 손잡이가 놓이는 칸(라이브러리가 자리를 잡아 준다). 메뉴가 이 칸에 매달린다. */
export const GripWrap = styled.div`
  position: relative;
  /* 글과 손잡이 사이의 틈. 좁은 화면은 왼쪽 여백이 22px 뿐이라 바짝 붙인다. */
  padding-right: 2px;
  font-family: var(--f-ui);

  ${WIDE} {
    padding-right: 6px;
  }
`;

/*
 * 끌던 블록이 놓일 자리의 줄. 블록과 블록 사이에만 선다(blocks.ts 의 dropBlock).
 */
export const DropLine = styled.div`
  position: absolute;
  z-index: 4;
  left: 0;
  right: 0;
  height: 3px;
  margin-top: -1.5px;
  border-radius: 2px;
  background: var(--ink);
  pointer-events: none;
`;

/* 메뉴가 놓이는 자리. 손잡이 아래에 열리고, 아래에 자리가 없으면 위로 열린다. */
export const BlockMenuAt = styled.div<{ $up: boolean }>`
  position: absolute;
  z-index: 2;
  left: 0;
  ${(p) => (p.$up ? "bottom: calc(100% + 6px);" : "top: calc(100% + 6px);")}
`;

export const BlockMenuCard = styled(Glass)`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
  width: 232px;
  padding: 6px;
  color: var(--ink);
  font-family: var(--f-ui);
  cursor: default;
  ${squircle(18)}

  p {
    grid-column: 1 / -1;
    margin: 0;
    padding: 9px 10px 4px;
    font-size: 12px;
    font-weight: 650;
    color: var(--ink-3);
  }
`;

export const BlockMenuItem = styled.button<{ $danger?: boolean; $on?: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 36px;
  padding: 0 10px;
  text-align: left;
  font-size: 13.5px;
  font-weight: ${(p) => (p.$on ? 700 : 550)};
  white-space: nowrap;
  color: ${(p) => (p.$danger ? "var(--danger)" : "var(--ink)")};
  background: ${(p) => (p.$on ? "rgba(128, 128, 128, 0.2)" : "transparent")};
  transition: background-color 120ms ${EASE};
  ${squircle(11)}

  svg {
    flex: none;
  }
  &:disabled {
    opacity: 0.32;
  }
  @media (hover: hover) {
    &:not(:disabled):hover {
      background: rgba(128, 128, 128, 0.2);
    }
  }
  @media (pointer: coarse) {
    height: 42px;
  }
`;

export const LinkField = styled.form`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 4px 0 12px;

  input {
    width: 220px;
    height: 34px;
    border: 0;
    outline: none;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 14px;
  }
  button {
    height: 30px;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 13px;
    font-weight: 650;
  }
`;

export const SlashCard = styled.div`
  width: 264px;
  max-height: 340px;
  overflow-y: auto;
  padding: 6px;
  background: var(--sheet);
  color: var(--ink);
  font-family: var(--f-ui);
  ${squircle(18)}
  ${float}
`;

export const SlashRow = styled.button<{ $on: boolean }>`
  display: grid;
  grid-template-columns: 26px 1fr auto;
  align-items: center;
  width: 100%;
  min-height: 40px;
  padding: 0 10px;
  text-align: left;
  font-size: 14.5px;
  font-weight: 550;
  background: ${(p) => (p.$on ? "var(--sunken)" : "transparent")};
  ${squircle(12)}

  small {
    font-size: 12.5px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

export const SlashEmpty = styled.p`
  padding: 12px;
  font-size: 14px;
  color: var(--ink-3);
`;

/* ─── 아래에 떠 있는 조작 막대 ────────────────────────────────────────── */

/* ─── 화면 자판 위의 서식 막대 ────────────────────────────────────────── */

/*
 * 자판이 올라와 있으면 그 바로 위에 붙는다(높이는 KeyboardBar 가 재서 올린다).
 * 화면 자판이 없는 터치 기기(자판을 붙인 태블릿)에서는 제출 막대가 있던 자리에
 * 놓인다. 좁은 화면에서는 아래 탭 바 위다 - 유리 위에 유리를 겹치지 않는다.
 */
export const KeyWrap = styled.div`
  position: fixed;
  /* 아래 탭 바(60)보다 위, 미리보기 막대(70)보다 아래. */
  z-index: 65;
  left: 8px;
  right: 8px;
  bottom: calc(18px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: center;
  pointer-events: none;
  will-change: transform;

  ${NARROW} {
    bottom: calc(84px + env(safe-area-inset-bottom));
  }
`;

export const KeyBar = styled(Glass)`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 2px;
  width: 100%;
  max-width: 560px;
  padding: 4px;
  border-radius: 24px;
`;

export const KeyScroll = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  gap: 2px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x;
  border-radius: 20px;
`;

export const KeyTool = styled.button<{ $on: boolean; $edge?: boolean }>`
  flex: none;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 20px;
  touch-action: manipulation;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  background: ${(p) =>
    p.$on ? "var(--ink)" : p.$edge ? "rgba(128, 128, 128, 0.2)" : "transparent"};
  transition: background-color 120ms ${EASE}, opacity 120ms ${EASE};

  &:disabled {
    opacity: 0.3;
  }
`;

export const DockWrap = styled.div<{ $typing?: boolean }>`
  position: fixed;
  z-index: 55;
  left: 0;
  /*
     버전 기록 패널이 오른쪽에 서 있으면 그 너비만큼 비킨다(패널이 --dd-side 를 적는다).
     글은 왼쪽으로 물러났는데 막대만 화면 한가운데 있으면 패널에 반쯤 가린다.
  */
  right: var(--dd-side, 0px);
  transition: right 240ms ${EASE};
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
  bottom: calc(18px + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  pointer-events: none;

  /* 좁은 화면에서는 아래 탭 바가 같은 자리에 있다. 그 위에 올려 둘 다 보이게 한다. */
  ${NARROW} {
    bottom: calc(84px + env(safe-area-inset-bottom));
  }

  /*
     화면 자판으로 쓰는 중에는 서식 막대가 이 자리를 쓴다. 제출 막대는 내리고,
     실패 알림만 서식 막대 위로 올려 보여준다. --dd-kb 는 화면 아래에서 서식
     막대의 윗변까지의 높이다(KeyboardBar 가 재서 적는다).
  */
  ${(p) =>
    p.$typing &&
    css`
      && {
        z-index: 66;
        bottom: calc(var(--dd-kb, 150px) + 8px);
      }
    `}
`;

export const Dock = styled(Glass)<{ $bare?: boolean }>`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 60px;
  padding: 7px 7px 7px 18px;
  /* 오른쪽에 단추가 없을 때. 글자가 둥근 끝에 붙지 않게 왼쪽과 같은 여백을 준다. */
  ${(p) => (p.$bare ? "padding-right: 18px;" : "")}
  border-radius: 999px;

  ${NARROW} {
    width: 100%;
    justify-content: space-between;
  }
`;

/**
 * 쓰는 도중에 생긴 실패를 알리는 한 줄. 막대 바로 위에 붙는다.
 * 잉크 면에 글자만 둔다. 아이콘이나 색 띠로 꾸미지 않는다.
 */
export const DockNote = styled.div<{ $plain?: boolean }>`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: min(560px, 100%);
  /* 닫는 단추가 없는 한 줄($plain)은 양쪽 여백이 같다. */
  padding: ${(p) => (p.$plain ? "9px 18px" : "9px 8px 9px 18px")};
  background: var(--ink);
  color: var(--paper);
  font-size: 13.5px;
  line-height: 1.5;
  ${squircle(18)}
  animation: dd-note-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);

  span {
    min-width: 0;
  }
  b {
    font-weight: 700;
  }

  button {
    flex: none;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 999px;
    color: inherit;
    opacity: 0.7;
  }
  button:hover {
    opacity: 1;
    background: rgba(128, 128, 128, 0.28);
  }

  @keyframes dd-note-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const DockText = styled.div`
  min-width: 0;
  font-size: 13.5px;
  line-height: 1.4;
  color: var(--ink-2);
  white-space: nowrap;

  b {
    display: block;
    font-weight: 650;
    color: var(--ink);
  }
`;

/*
 * 함께 쓰는 사람. 막대에서는 얼굴을 조금씩 겹쳐 세운다(좁은 화면에서 저장 문구와
 * 제출 단추가 같이 들어가야 한다). 겹친 자리는 막대 색의 테로 가른다.
 */
export const Faces = styled.div`
  display: flex;
  align-items: center;
  padding-left: 4px;

  /* 4px 만 겹친다. 따라가는 얼굴의 테가 옆 얼굴의 첫 글자를 가리지 않는 폭이다. */
  > button {
    margin-left: -4px;
    box-shadow: 0 0 0 2px var(--glass-solid);
  }
`;

/*
 * 얼굴 단추. 누르면 그 사람을 따라간다(커서가 있는 곳으로 화면이 간다).
 * 따라가는 얼굴에는 잉크 테를 두른다. 테는 가만히 있다 - 깜빡이거나 숨 쉬지 않는다.
 * 얼굴의 모양(연속 곡선, 한 변의 27%)은 안의 타일과 같아야 테가 어긋나지 않는다.
 */
export const FaceButton = styled.button<{ $size: number }>`
  position: relative;
  flex: none;
  display: grid;
  padding: 0;
  ${(p) => squircle(Math.round(p.$size * 0.27))}
  ${press}

  /* 얼굴은 작다. 손가락이 닿는 자리는 위아래로 넓힌다. */
  &::after {
    content: "";
    position: absolute;
    inset: -8px -1px;
  }

  &[aria-pressed="true"] {
    z-index: 1;
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }
  /* 초점 테는 공용 것(base.ts)을 쓴다. 겹친 이웃 얼굴 위로만 올린다. */
  &:focus-visible {
    z-index: 1;
  }
`;

export const FaceMore = styled.span`
  margin-left: 6px;
  font-size: 12.5px;
  font-weight: 650;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
`;

const dockButton = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 46px;
  padding: 0 22px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  transition: transform 120ms ${EASE}, opacity 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.45;
  }
`;

export const Primary = styled.button`
  ${dockButton}
  background: var(--field);
  color: var(--on-field);
`;

export const Quiet = styled.button`
  ${dockButton}
  padding: 0 16px;
  color: var(--ink);

  @media (hover: hover) {
    &:hover {
      background: rgba(128, 128, 128, 0.16);
    }
  }
`;

export const DockSpace = styled.div`
  height: 120px;

  ${NARROW} {
    height: 96px;
  }
`;

export const Notice = styled.p<{ $bad?: boolean }>`
  margin-bottom: 26px;
  padding: 14px 18px;
  background: var(--sunken);
  color: ${(p) => (p.$bad ? "var(--danger)" : "var(--ink-2)")};
  font-size: 14.5px;
  line-height: 1.6;
  ${squircle(14)}
`;
