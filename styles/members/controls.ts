import styled from "styled-components";

import { EASE, float, squircle } from "styles/demoday/base";

/* 직접 그린 입력 부품들. 브라우저가 그리는 체크 상자, 날짜 고르기, 자동완성 목록을 쓰지 않는다. */

/* ─── 체크 ────────────────────────────────────────────────────────────── */

export const CheckRow = styled.button`
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  width: 100%;
  padding: 6px 0;
  text-align: left;

  > i {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    border: 1.5px solid var(--line-strong);
    border-radius: 7px;
    background: var(--sheet);
    color: var(--paper);
    transition: background-color 120ms ${EASE}, border-color 120ms ${EASE};
  }
  &[aria-checked="true"] > i {
    border-color: var(--ink);
    background: var(--ink);
  }
  > span {
    font-size: 15px;
    font-weight: 650;
    line-height: 1.5;
  }
  > span small {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    font-weight: 450;
    color: var(--ink-3);
  }
  &:disabled {
    cursor: default;
  }
  &:disabled > i {
    opacity: 0.5;
  }
`;

/* ─── 제안 목록 ───────────────────────────────────────────────────────── */

export const SuggestWrap = styled.div`
  position: relative;
`;

export const SuggestList = styled.ul`
  position: absolute;
  z-index: 30;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  max-height: 264px;
  overflow-y: auto;
  padding: 6px;
  list-style: none;
  background: var(--sheet);
  ${squircle(18)}
  ${float}
`;

export const SuggestItem = styled.li<{ $on: boolean }>`
  display: flex;
  align-items: center;
  min-height: 42px;
  padding: 0 12px;
  font-size: 15px;
  cursor: pointer;
  background: ${(p) => (p.$on ? "var(--sunken)" : "transparent")};
  ${squircle(12)}
`;

/* ─── 비밀번호 규칙 ───────────────────────────────────────────────────── */

export const FieldHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;

  > span {
    font-size: 14px;
    font-weight: 650;
  }
  > button {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

export const Rules = styled.ul`
  display: grid;
  gap: 4px;
  margin-top: 2px;
  list-style: none;
`;

/* 지킨 규칙은 잉크로, 아직인 것은 옅게. 색으로 가르지 않는다. */
export const Rule = styled.li<{ $ok: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  line-height: 1.5;
  color: ${(p) => (p.$ok ? "var(--ink)" : "var(--ink-3)")};
  font-weight: ${(p) => (p.$ok ? 600 : 450)};
`;

/* ─── 파일 고르기 ─────────────────────────────────────────────────────── */

export const FileRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  color: var(--ink-3);
`;
