import { css, keyframes } from "styled-components";

import { EASE, EASE_SHEET } from "./base";

/**
 * 움직임의 공용 도구.
 *
 * 화면마다 따로 지으면 빠르기와 곡선이 제각각이 된다. 여기 있는 것만 쓴다.
 * 규칙은 docs/demoday/DESIGN.md 10 에 있다. 요약:
 *   - 움직임은 "무슨 일이 일어났는가" 를 알리는 데만 쓴다. 꾸미려고 넣지 않는다.
 *   - transform 과 opacity 만 움직인다. 크기·여백을 움직이면 글이 밀린다.
 *   - 들어올 때는 길고 부드럽게(360~520ms), 누를 때는 짧게(120ms).
 *   - 줄이 여러 개면 위에서부터 차례로(한 줄에 35~50ms 차이, 여덟 줄까지만).
 *   - prefers-reduced-motion 이면 자리 이동 없이 바로 보인다.
 *
 * 들어오는 움직임은 끝난 뒤에 아무것도 붙들지 않는다(animation-fill-mode: backwards).
 * 끝 모습을 붙들면(both · forwards) 그 요소의 transform 과 opacity 를 애니메이션이
 * 계속 쥐고 있어서 두 가지가 깨진다.
 *   - 같은 요소에 건 press(눌림)와 흐려짐이 먹지 않는다. 애니메이션이 이긴다.
 *   - transform 이 남아 있는 요소는 그 안의 position: fixed 를 화면이 아니라 자기에게
 *     붙인다. 그 안에서 연 선택 시트나 아래 막대가 엉뚱한 곳에 뜬다.
 * 시작 모습만 미리 입히고(지연되는 동안 보이지 않게), 끝나면 원래 모습으로 돌아간다.
 */

export const DUR = { press: 120, hover: 160, pop: 200, enter: 460, sheet: 500 } as const;

const riseKf = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const fadeKf = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const popKf = keyframes`
  from { opacity: 0; transform: translateY(-4px) scale(0.97); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
`;

const reduce = css`
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

/** 아래에서 올라오며 나타난다. 화면이 열릴 때의 구역, 새로 생긴 줄. */
export const rise = (delayMs = 0) => css`
  animation: ${riseKf} ${DUR.enter}ms ${EASE} backwards;
  animation-delay: ${delayMs}ms;
  ${reduce}
`;

/** 자리는 그대로, 옅은 데서 나타난다. 화면에 붙어 있는 것(막대)이 든 덩어리에 쓴다. */
export const fade = (delayMs = 0) => css`
  animation: ${fadeKf} 320ms ${EASE} backwards;
  animation-delay: ${delayMs}ms;
  ${reduce}
`;

/** 팝오버와 메뉴. 누른 자리에서 조금 커지며 나온다. */
export const pop = css`
  animation: ${popKf} ${DUR.pop}ms ${EASE} backwards;
  ${reduce}
`;

/**
 * 자식들이 위에서부터 차례로 올라온다. 목록과 표에 쓴다.
 * 여덟째부터는 함께 나온다 - 긴 목록의 끝을 기다리게 하지 않는다.
 */
export const stagger = (stepMs = 42, startMs = 0) => css`
  > * {
    animation: ${riseKf} ${DUR.enter}ms ${EASE} backwards;
  }
  ${Array.from({ length: 8 }, (_, i) =>
    css`
      > *:nth-child(${i + 1}) {
        animation-delay: ${startMs + i * stepMs}ms;
      }
    `,
  )}
  > *:nth-child(n + 9) {
    animation-delay: ${startMs + 8 * stepMs}ms;
  }
  @media (prefers-reduced-motion: reduce) {
    > * {
      animation: none;
    }
  }
`;

/** 누르는 것 모두. 눌렸다는 것을 손이 떼기 전에 알린다. */
export const press = css`
  transition: transform ${DUR.press}ms ${EASE};
  &:active:not(:disabled) {
    transform: scale(0.97);
  }
`;

/**
 * 줄 전체가 링크인 목록의 줄. 올리면 글이 2px 나아가고 끝의 화살표가 나타난다.
 * 화살표가 될 요소에 data-go 를 붙인다(없어도 된다).
 */
export const rowHover = css`
  > * {
    transition: transform ${DUR.hover}ms ${EASE};
  }
  [data-go] {
    opacity: 0;
    transform: translateX(-4px);
    transition:
      opacity ${DUR.hover}ms ${EASE},
      transform ${DUR.hover}ms ${EASE};
  }
  @media (hover: hover) {
    &:hover > *:not([data-go]):not(:last-child) {
      transform: translateX(2px);
    }
    &:hover [data-go] {
      opacity: 1;
      transform: translateX(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    > *,
    [data-go] {
      transition: none;
    }
  }
`;

/** 아래에서 올라오는 시트(모바일). */
export const sheetEase = EASE_SHEET;
