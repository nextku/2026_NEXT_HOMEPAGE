import styled from "styled-components";
import { THEME } from "styles/theme";

/**
 * 탭으로 나뉜 페이지의 틀.
 *
 * 전에는 화면 폭을 자바스크립트로 재서 여백을 정했고(isMobile), 그 값을 알기
 * 전에는 아무것도 그리지 않았다. 그래서 서버가 보낸 HTML 이 비어 있었다.
 * 폭에 따른 차이는 CSS 가 정하게 하고 내용은 서버에서 바로 그린다.
 */
export const Container = styled.div`
  width: 100%;
  /* 고정 헤더 높이만큼 */
  padding-top: 107px;

  @media (max-width: 820px) {
    padding: 60px 0 0;
  }
`;

/**
 * 탭 줄. 탭 하나하나가 그 주소로 가는 링크다.
 *
 * 모양은 전에 쓰던 antd Tabs 와 같게 맞췄다(가운데 정렬, 오렌지 밑줄).
 * 탭이 화면보다 길면 옆으로 넘긴다. 안쪽 묶음에 margin auto 를 줘서, 넘치지
 * 않을 때는 가운데에 오고 넘칠 때는 왼쪽부터 잘리지 않고 시작한다.
 */
export const TabBar = styled.nav`
  margin-bottom: 16px;
  box-shadow: inset 0 -1px 0 rgba(5, 5, 5, 0.06);
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

export const TabList = styled.ul`
  display: flex;
  width: max-content;
  margin: 0 auto;
  padding: 0;
  list-style: none;
`;

export const Tab = styled.a<{ $on: boolean }>`
  position: relative;
  display: block;
  margin: 0 3.2rem;
  padding: 12px 0;
  font-size: 14px;
  line-height: 1.5714;
  white-space: nowrap;
  color: ${({ $on }) => ($on ? THEME.ORANGE : "rgba(0, 0, 0, 0.88)")};
  transition: color 0.3s;

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background: ${THEME.ORANGE};
    transform: scaleX(${({ $on }) => ($on ? 1 : 0)});
    transition: transform 0.3s;
  }

  @media (max-width: 820px) {
    margin: 0 1.6rem;
  }
  @media (any-hover: hover) {
    &:hover {
      color: ${THEME.ORANGE};
    }
  }
  &:focus-visible {
    outline: 2px solid ${THEME.ORANGE};
    outline-offset: 2px;
  }
`;
