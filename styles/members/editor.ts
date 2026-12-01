import styled, { css } from "styled-components";

import Glass from "components/demoday/Glass";
import { EASE, NARROW, WIDE, float, squircle } from "styles/demoday/base";
import { docStyles } from "styles/demoday/doc";

/*
 * 게시판 글의 편집기와 읽는 화면.
 *
 * 글의 조판은 데모데이 트래커와 같은 것(docStyles)을 쓴다. 같은 사람이 두 곳에서
 * 글을 쓰는데 목록의 들여쓰기나 인용의 생김새가 다르면 안 된다. 제목만 키운다 -
 * 트래커는 항목 제목이 따로 있어 본문 제목을 작게 두었지만, 게시판 글은 본문
 * 제목이 글의 뼈대다.
 */

const prose = css`
  ${docStyles}

  .ProseMirror {
    font-size: 16.5px;
    line-height: 1.8;
  }
  .ProseMirror h1 {
    margin-top: 1.6em;
    font-size: 26px;
    font-weight: 780;
    line-height: 1.35;
    letter-spacing: -0.03em;
  }
  .ProseMirror h2 {
    margin-top: 1.5em;
    font-size: 21px;
    font-weight: 750;
    line-height: 1.4;
  }
  .ProseMirror h3 {
    margin-top: 1.35em;
    font-size: 17.5px;
    font-weight: 700;
  }
  .ProseMirror > :first-child {
    margin-top: 0;
  }
`;

/* ─── 읽기 ────────────────────────────────────────────────────────────── */

export const Article = styled.article`
  ${prose}

  .ProseMirror {
    min-height: 0;
  }
`;

/* ─── 쓰기 ────────────────────────────────────────────────────────────── */

export const EditorShell = styled.div`
  position: relative;
  min-height: 360px;
`;

/*
 * 도구 막대. 글 위에 떠서 따라온다(글라스는 떠 있는 조작 층에만 쓴다).
 * 넓은 화면에서는 내비게이션 캡슐 바로 아래에 붙고, 좁은 화면에서는 화면 위에
 * 붙어 가로로 넘긴다.
 */
export const Toolbar = styled(Glass)`
  position: sticky;
  z-index: 20;
  top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px;
  overflow-x: auto;
  scrollbar-width: none;
  ${squircle(20)}

  /*
     좁은 화면에서는 막대를 가로로 넘겨야 끝이 보인다. 사진은 가장 자주 쓰는데
     맨 끝에 있으면 있는 줄도 모른다. 맨 앞으로 옮긴다.
  */
  ${NARROW} {
    > :last-child {
      order: -1;
    }
  }

  ${WIDE} {
    top: 80px;
    overflow: visible;
    border-radius: 999px;
  }
`;

export const ToolGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
`;

export const Tool = styled.button<{ $on?: boolean }>`
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "transparent")};
  transition: background-color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      background: ${(p) => (p.$on ? "var(--ink)" : "rgba(128,128,128,.18)")};
    }
  }

  ${NARROW} {
    width: 44px;
    height: 44px;
  }
`;

export const ToolDivider = styled.span`
  flex: none;
  width: 1px;
  height: 18px;
  margin: 0 5px;
  background: var(--line-strong);
  opacity: 0.5;
`;

/* 사진은 글자를 붙인다. 아이콘만으로는 누를 수 있는 것인지 알아보지 못했다. */
export const ToolImage = styled.button`
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 15px 0 12px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font-size: 13.5px;
  font-weight: 650;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  transition: transform 120ms ${EASE}, opacity 120ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.6;
  }

  ${NARROW} {
    height: 44px;
  }
`;

/* 글을 끌어 선택했을 때 뜨는 막대. */
export const Bubble = styled(Glass)`
  display: flex;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
`;

export const EditorBody = styled.div`
  ${prose}
  margin-top: 26px;
  cursor: text;

  .ProseMirror {
    min-height: 300px;
    padding-bottom: 40px;
  }
`;

export const EditorError = styled.p`
  margin-top: 12px;
  padding: 13px 16px;
  background: var(--sunken);
  color: var(--danger);
  font-size: 14.5px;
  line-height: 1.6;
  ${squircle(14)}
`;

export const EditorHint = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
  font-size: 13px;
  line-height: 1.6;
  color: var(--ink-3);

  code {
    padding: 0.1em 0.42em;
    border-radius: 6px;
    background: var(--sunken);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.92em;
    color: var(--ink-2);
  }

  ${NARROW} {
    /* 좁은 화면에서는 글쇠 안내가 쓸모없다(자판에 그 글쇠가 한 번에 없다). */
    span:not(:last-child) {
      display: none;
    }
  }
`;

/* ─── '/' 목록 ────────────────────────────────────────────────────────── */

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
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 40px;
  padding: 0 12px;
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
