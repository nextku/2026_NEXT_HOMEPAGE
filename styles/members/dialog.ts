import styled, { keyframes } from "styled-components";

import { EASE, EASE_SHEET, NARROW, WIDE, float, squircle } from "styles/demoday/base";

/*
 * 확인 상자와 한 줄 묻는 상자.
 *
 * 넓은 화면에서는 가운데에 작게 뜨고, 좁은 화면에서는 아래에서 시트로 올라온다
 * (DESIGN.md 11). 되돌릴 수 없는 일을 묻는 자리라 꾸미지 않는다 - 무엇을 하는지
 * 한 줄, 어떻게 되는지 한 줄, 버튼 둘.
 */

const dim = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const pop = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
`;

const rise = keyframes`
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
`;

export const Backdrop = styled.div`
  position: fixed;
  z-index: 90;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.36);
  animation: ${dim} 180ms ${EASE};

  ${NARROW} {
    place-items: end stretch;
    padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
  }
`;

export const Card = styled.div`
  width: 100%;
  max-width: 420px;
  padding: 26px 26px 22px;
  background: var(--sheet);
  color: var(--ink);
  ${squircle(28)}
  ${float}

  h2 {
    font-size: 19px;
    font-weight: 750;
    line-height: 1.4;
    letter-spacing: -0.025em;
    word-break: keep-all;
  }
  p {
    margin-top: 8px;
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--ink-2);
    word-break: keep-all;
  }

  ${WIDE} {
    animation: ${pop} 180ms ${EASE};
  }
  ${NARROW} {
    max-width: none;
    padding: 24px 22px 18px;
    animation: ${rise} 500ms ${EASE_SHEET};
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 22px;

  ${NARROW} {
    > * {
      flex: 1;
    }
  }
`;

export const FieldGap = styled.div`
  margin-top: 16px;
`;
