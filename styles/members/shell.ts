import styled, { keyframes } from "styled-components";

import { EASE, EASE_SHEET, NARROW, WIDE, float, squircle } from "styles/demoday/base";

/*
 * 학회원 공간의 뼈대에서 데모데이 것과 다른 부분.
 *
 * 떠 있는 캡슐과 아래 탭 바는 데모데이 작업 공간의 것(styles/demoday/shell)을
 * 그대로 가져다 쓴다. 두 곳을 오갈 때 내비게이션의 자리와 생김새가 같아야
 * 한 공간으로 읽힌다. 여기에는 이름을 눌렀을 때 나오는 메뉴만 둔다.
 */

/** 캡슐과 메뉴가 같은 기준점을 갖게 감싼다. 메뉴가 캡슐의 오른쪽 끝에 맞는다. */
export const CapsuleWrap = styled.div`
  position: relative;
  pointer-events: auto;
`;

export const MeButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  margin-left: 6px;
  padding: 0 12px 0 14px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  background: rgba(128, 128, 128, 0.14);
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
`;

/** 좁은 화면 위쪽의 이름 버튼. 누르는 자리가 44px 는 되어야 한다. */
export const MobileMe = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  margin-right: -10px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
`;

/** 숫자 하나. 승인을 기다리는 사람 수처럼 탭 이름 옆에 붙는다. */
export const Count = styled.span`
  margin-left: 6px;
  font-family: var(--f-poster-latin);
  font-variation-settings: "wdth" 78;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink-3);
`;

const pop = keyframes`
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const rise = keyframes`
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
`;

const dim = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

/* 좁은 화면에서만 깔린다. 넓은 화면의 메뉴는 누른 자리 아래에 작게 뜬다. */
export const Scrim = styled.div`
  display: none;

  ${NARROW} {
    display: block;
    position: fixed;
    z-index: 79;
    inset: 0;
    background: rgba(0, 0, 0, 0.36);
    animation: ${dim} 240ms ${EASE};
  }
`;

export const Menu = styled.div`
  z-index: 80;
  padding: 8px;
  background: var(--sheet);
  color: var(--ink);

  header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px 12px;
  }
  header b {
    display: block;
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  header small {
    font-size: 13px;
    color: var(--ink-3);
  }

  /* 메뉴의 줄만 이 모양이다. 안에 든 다른 단추(화면 모드 고르기)는 자기 모양을 쓴다. */
  [role="menuitem"] {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 0 12px;
    text-align: left;
    font-size: 15px;
    font-weight: 550;
    ${squircle(12)}
  }
  @media (hover: hover) {
    [role="menuitem"]:hover {
      background: var(--sunken);
    }
  }

  ${WIDE} {
    position: absolute;
    top: calc(100% + 10px);
    right: 0;
    min-width: 216px;
    ${squircle(20)}
    ${float}
    animation: ${pop} 180ms ${EASE};
  }

  /* 좁은 화면에서는 아래에서 올라오는 시트다. 엄지가 닿는 곳에 놓인다. */
  ${NARROW} {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: calc(12px + env(safe-area-inset-bottom));
    padding: 10px;
    ${squircle(28)}
    animation: ${rise} 500ms ${EASE_SHEET};

    [role="menuitem"] {
      min-height: 52px;
      font-size: 16px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* 사진, 없으면 성 한 글자. 색을 쓰지 않고 잉크 면에 글자를 올린다. */
export const Avatar = styled.span`
  flex: none;
  display: inline-grid;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: var(--ink);
  color: var(--paper);
  font-weight: 700;
  line-height: 1;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

/* 메뉴 안의 설정 한 줄(화면 모드). 이름표가 위, 고르는 칸이 아래. */
export const MenuGroup = styled.div`
  padding: 10px 12px 12px;

  > span {
    display: block;
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--ink-3);
  }
`;
