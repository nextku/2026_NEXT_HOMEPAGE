import styled, { css } from "styled-components";

import { EASE, NARROW, poster, squircle } from "styles/demoday/base";
import { DUR, fade } from "styles/demoday/motion";

import { RAIL, input, keepPill, reach } from "./ui";

/*
 * 들어오기 전의 화면(로그인 · 가입 · 비밀번호 재설정).
 *
 * 글자, 칸, 단추는 학회원 공간의 것을 그대로 쓴다. 로그인한 뒤의 화면과 같은
 * 물건으로 보여야 "들어간다" 는 느낌이 이어진다.
 *
 * 다만 이 화면 위에는 공개 사이트의 머리가 그대로 얹힌다(pages/_app.tsx 가
 * 정한다). 그 머리는 밝은 바탕을 전제로 그려져 있다 - 검은 로고, 검은 글자,
 * 위에서 아래로 옅어지는 흰 띠. 그래서 두 가지를 맞춘다.
 *   - 바닥은 회색(--paper)이 아니라 흰 면(--sheet)이다. 회색 바닥 위에서는 머리의
 *     흰 띠가 얼룩처럼 보인다.
 *   - 화면 모드는 밝게로 고정한다. 어둡게 두면 머리의 로고와 메뉴가 보이지 않는다.
 */

/*
 * 밝은 쪽의 값. styles/demoday/base.ts 의 .dd 에 적힌 것과 같아야 한다.
 *
 * 기기가 어두운 경우는 data-theme="light" 가 막아 준다. 사람이 계정 메뉴에서
 * 직접 "어둡게" 를 고른 경우(html 에 data-dd-theme="dark")는 그 규칙이 더 세서,
 * 여기서 한 번 더 밝은 값을 적어 이긴다. base.ts 가 밝은 값을 내보내게 되면
 * 이 묶음은 지우고 그것을 쓴다.
 */
const light = css`
  --paper: #f2f2f2;
  --sheet: #ffffff;
  --nav-pill: #ffffff;
  --sunken: #e8e8e8;
  --line: #e3e3e3;
  --rule: #141414;
  --line-strong: #8c8c8c;
  --ink: #141414;
  --ink-2: #5c5c5c;
  --ink-3: #6b6b6b;
  --accent-ink: #a85400;
  --stamp: #c8501a;
  --danger: #c0362c;
  --ok: #1e7a4c;
  --glass: rgba(255, 255, 255, 0.58);
  --glass-rim: rgba(255, 255, 255, 0.7);
  --glass-solid: #ffffff;
  color-scheme: light;
`;

export const Root = styled.div`
  && {
    background: var(--sheet);
  }

  /*
     :root 로 시작하면 안 된다. styled-components 가 ":" 로 시작하는 선택자를 이
     요소의 가상 클래스로 읽어 앞에 클래스를 붙여 버린다(.x:root ...). html 로 쓴다.
  */
  html[data-dd-theme="dark"] &&& {
    ${light}
  }
`;

/*
 * 넓은 화면: 왼쪽에 무엇을 하는 화면인지(큰 제목), 오른쪽에 그 일을 하는 칸.
 * 눈은 제목에서 한 번 멈추고 오른쪽으로 건너가 위에서 아래로 내려간다.
 * 좁은 화면: 제목, 그 아래 칸. 한 단이다.
 */
export const Stage = styled.main`
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  /* 위쪽은 공개 사이트의 머리가 지나가는 자리다. */
  padding: calc(96px + env(safe-area-inset-top)) 22px calc(72px + env(safe-area-inset-bottom));

  ${RAIL} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 420px;
    column-gap: 72px;
    align-items: start;
    max-width: 1060px;
    padding: 168px 24px 120px;
  }
`;

export const Intro = styled.header`
  display: grid;
  gap: 14px;
  margin-bottom: 30px;

  ${RAIL} {
    position: sticky;
    top: 168px;
    gap: 18px;
    margin-bottom: 0;
  }
`;

export const Title = styled.h1`
  ${poster}
  font-size: 34px;
  line-height: 1.14;
  letter-spacing: -0.04em;
  word-break: keep-all;

  ${RAIL} {
    font-size: clamp(52px, 5vw, 68px);
    line-height: 1.08;
  }
`;

export const Lead = styled.p`
  max-width: 420px;
  font-size: 15.5px;
  line-height: 1.7;
  color: var(--ink-2);
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

/* 칸이 놓이는 단. 모드가 바뀌면(로그인 → 가입) 옅은 데서 나타난다. */
export const Panel = styled.div`
  display: grid;
  gap: 18px;
  min-width: 0;
  ${fade()}

  ${RAIL} {
    padding-top: 8px;
  }
`;

export const Form = styled.form`
  display: grid;
  gap: 18px;
`;

/* 구글의 규정대로 흰 바탕에 G 표. 테두리는 입력 칸과 같은 줄이다. */
export const Google = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 50px;
  padding: 0 20px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--sheet);
  color: var(--ink);
  font-size: 15.5px;
  font-weight: 650;
  white-space: nowrap;
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.hover}ms ${EASE},
    opacity ${DUR.hover}ms ${EASE};

  svg {
    flex: none;
    width: 18px;
    height: 18px;
  }
  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.4;
  }
  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: var(--paper);
    }
  }
  ${keepPill}
`;

/* "또는 메일로". 양옆에 가는 줄 - 위아래가 서로 다른 길이라는 것만 알린다. */
export const Or = styled.p`
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13.5px;
  color: var(--ink-3);

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--line);
  }
`;

/** 여섯 자리 인증 코드. 자릿수를 눈으로 세기 쉽게 크고 넓게 둔다. */
export const Code = styled.input`
  ${input}
  height: 60px;
  padding: 0 14px 0 calc(14px + 0.36em);
  font-family: var(--f-poster-latin);
  font-variation-settings: "wdth" 80;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 0.36em;
  text-align: center;
  font-variant-numeric: tabular-nums;
  ${squircle(14)}

  &::placeholder {
    font-weight: 600;
    color: var(--line-strong);
    opacity: 0.5;
  }
  /* 초점을 받아도 모서리는 그대로다(ui.ts 의 input 과 같은 까닭). */
  &&&:focus,
  &&&:focus-visible {
    ${squircle(14)}
  }
`;

/* 칸 아래의 한두 줄. 다른 길로 가는 글자 단추가 여기 놓인다. */
export const Note = styled.p`
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink-3);
  word-break: keep-all;

  a {
    color: var(--ink-2);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }
`;

export const LinkButton = styled.button`
  display: inline;
  padding: 0;
  font-size: inherit;
  font-weight: 650;
  color: var(--ink);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  transition: text-decoration-color ${DUR.hover}ms ${EASE};

  @media (hover: hover) {
    &:hover:not(:disabled) {
      text-decoration-color: currentColor;
    }
  }
  &:disabled {
    color: var(--ink-3);
    text-decoration: none;
  }

  /* 글자뿐이라 좁은 화면에서는 닿는 면을 위아래로 넓힌다. */
  ${NARROW} {
    position: relative;
    &::after {
      content: "";
      position: absolute;
      inset: -13px -4px;
    }
  }
`;

/* 길을 바꾸는 줄들 사이의 간격. 손가락으로 누를 때 서로 닿지 않게 띄운다. */
export const Ways = styled.div`
  display: grid;
  gap: 6px;

  ${NARROW} {
    gap: 14px;
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export { reach };
