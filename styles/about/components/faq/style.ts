import styled from "styled-components";

/**
 * 자주 묻는 질문.
 *
 * 처음에는 질문과 답을 전부 펼쳐 두었다. 질문이 스무 개 가까이 되자 원하는
 * 질문을 찾기 전에 남의 답을 한참 지나가야 했다. 질문만 줄지어 두고 누른 것만
 * 편다. 답은 접혀 있어도 HTML 에는 그대로 있으므로 검색에는 차이가 없다.
 *
 * 줄 사이의 가는 선은 장식이 아니라 누르는 칸의 경계다. 선이 없으면 질문들이
 * 한 덩어리 글로 읽혀 어디를 누르는지 알 수 없다.
 */

const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
const FOLD = "0.44s";

export const Section = styled.section`
  /* 아래 세 값은 옆 목차(Archive 탭의 스타일)가 읽는다. Archive 의 Section 과 같다. */
  --gutter: clamp(2rem, 5vw, 6rem);
  /* 고정 헤더 높이. 가로 목차가 그 바로 아래에 붙는다. */
  --header: 6rem;
  /* 목차로 이동했을 때 묶음 제목 위에 남길 여백. 헤더 몫은 html 이 이미 뺀다. */
  --anchor: 3.6rem;

  @media (min-width: 821px) {
    --header: 10rem;
  }
  @media (min-width: 72rem) {
    --anchor: 3rem;
  }

  width: 100%;
  /* 글 폭(86rem)에 목차 열과 그 사이 간격을 더한 폭 */
  max-width: 108rem;
  margin: 0 auto;
  padding: clamp(3.2rem, 6vw, 7.2rem) var(--gutter) clamp(6rem, 10vw, 12rem);
`;

export const Groups = styled.div`
  display: grid;
  gap: clamp(5.2rem, 6.5vw, 7.2rem);
`;

export const Group = styled.section`
  scroll-margin-top: var(--anchor);

  & h4 {
    margin: 0;
    font: inherit;
  }
`;

export const GroupTitle = styled.h3`
  margin: 0 0 clamp(1.2rem, 1.6vw, 1.6rem);
  font-size: clamp(1.9rem, 2.2vw, 2.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #17150f;
`;

export const Item = styled.div`
  box-shadow: inset 0 1px 0 #e7e2d8;

  &:last-child {
    box-shadow:
      inset 0 1px 0 #e7e2d8,
      inset 0 -1px 0 #e7e2d8;
  }
`;

/**
 * 더하기 표시. 세로 막대가 누우면서 빼기가 된다.
 * 막대 두 개를 겹쳐 그려서 글꼴과 무관하게 같은 모양이 나온다.
 */
export const Sign = styled.span<{ $open: boolean }>`
  position: relative;
  flex: 0 0 auto;
  width: 1.5rem;
  height: 1.5rem;
  /* 질문이 두 줄이 되어도 첫 줄 가운데에 맞춘다(줄 높이 1.45em 에서 제 높이를 뺀 절반) */
  margin-top: calc((1.45em - 1.5rem) / 2);
  color: ${({ $open }) => ($open ? "#17150f" : "#a09a91")};
  transition: color 0.2s ease;

  &::before,
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 2px;
    margin-top: -1px;
    border-radius: 1px;
    background: currentColor;
    transition: transform ${FOLD} ${ease};
  }
  &::after {
    transform: rotate(${({ $open }) => ($open ? 0 : 90)}deg);
  }

  @media (prefers-reduced-motion: reduce) {
    &::before,
    &::after {
      transition: none;
    }
  }
`;

export const Question = styled.button`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2.4rem;
  width: 100%;
  /* 손가락으로 누르는 높이 */
  min-height: 6rem;
  padding: 1.9rem 0.4rem 1.9rem 0;
  border: 0;
  background: none;
  cursor: pointer;
  text-align: left;
  font: inherit;
  font-size: clamp(1.65rem, 1.8vw, 1.8rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.45;
  color: #17150f;
  word-break: keep-all;

  @media (any-hover: hover) {
    &:hover ${Sign} {
      color: #17150f;
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 2px;
  }
`;

/**
 * 답이 접히는 칸.
 *
 * 높이를 숫자로 재지 않고 격자의 줄 크기(0fr ↔ 1fr)를 바꿔서 접는다. 답의 길이가
 * 제각각이어도 같은 식으로 움직이고, 글자 크기가 바뀌어도 다시 잴 필요가 없다.
 * 다 접힌 뒤에는 visibility 로 감춰서 접힌 답 안의 링크에 초점이 가지 않게 한다.
 */
export const Fold = styled.div<{ $open: boolean }>`
  display: grid;
  grid-template-rows: ${({ $open }) => ($open ? "1fr" : "0fr")};
  visibility: ${({ $open }) => ($open ? "visible" : "hidden")};
  transition:
    grid-template-rows ${FOLD} ${ease},
    visibility 0s linear ${({ $open }) => ($open ? "0s" : FOLD)};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Answer = styled.div<{ $open: boolean }>`
  min-height: 0;
  overflow: hidden;

  & p {
    margin: 0;
    /* 오른쪽은 더하기 표시 아래를 비워 둔다 */
    padding: 0 4rem 2.4rem 0;
    font-size: clamp(1.5rem, 1.6vw, 1.65rem);
    line-height: 1.8;
    letter-spacing: -0.025em;
    color: #6f695f;
    word-break: keep-all;
    max-width: 62ch;
    /* 칸이 열리는 동안 글은 조금 늦게, 살짝 아래로 내려오며 나타난다 */
    opacity: ${({ $open }) => ($open ? 1 : 0)};
    transform: translate3d(0, ${({ $open }) => ($open ? "0" : "-0.6rem")}, 0);
    transition:
      opacity 0.3s ease ${({ $open }) => ($open ? "0.1s" : "0s")},
      transform ${FOLD} ${ease};
  }
  & a {
    color: #17150f;
    font-weight: 600;
    box-shadow: inset 0 -1px 0 #cfc8bc;
  }

  @media (any-hover: hover) {
    & a:hover {
      box-shadow: inset 0 -1px 0 #f7941e;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & p {
      transition: none;
      transform: none;
    }
  }
`;

/* ------------------------------------------------------------------ */
/* 옆 목차                                                             */
/*                                                                    */
/* 전에는 Archive 탭의 목차 스타일을 그대로 가져다 썼다. Archive 목차를     */
/* 달 다섯 줄로 고치면서 묶음(IndexGroup)이 없어졌고, 여기서 그것을 그리려다 */
/* 화면이 통째로 죽었다. 남의 화면 스타일에 기대지 않게 여기에 따로 둔다.    */
/* ------------------------------------------------------------------ */

export const Layout = styled.div`
  @media (min-width: 72rem) {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr);
    gap: clamp(4rem, 5vw, 7.2rem);
    align-items: start;
  }
`;

export const Content = styled.div`
  min-width: 0;
`;

/**
 * 묶음 이름을 늘어놓고, 누르면 그 자리로 간다. 지금 읽는 곳은 표시해 둔다.
 *
 * 좁은 화면: 헤더 아래에 붙는 가로 줄. 옆으로 넘겨 고른다.
 * 넓은 화면: 왼쪽에 붙는 세로 목록.
 */
export const Index = styled.nav`
  position: sticky;
  top: var(--header);
  z-index: 4;
  margin: 0 calc(var(--gutter) * -1) clamp(2.8rem, 4vw, 4rem);
  background: rgba(255, 255, 255, 0.9);
  -webkit-backdrop-filter: saturate(1.4) blur(12px);
  backdrop-filter: saturate(1.4) blur(12px);

  @media (min-width: 72rem) {
    top: 13rem;
    margin: 0;
    background: none;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
`;

export const IndexList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0 calc(var(--gutter) - 1rem);
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (min-width: 72rem) {
    display: grid;
    gap: 2.2rem;
    padding: 0;
    overflow: visible;
  }
`;

export const IndexGroup = styled.li`
  /* 좁은 화면에서는 묶음을 풀어 버튼들이 한 줄에 놓이게 한다 */
  display: contents;

  & > span {
    display: none;
  }
  & > ul {
    display: contents;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  @media (min-width: 72rem) {
    display: block;

    & > span {
      display: block;
      margin-bottom: 0.6rem;
      font-size: 1.3rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #17150f;
      font-variant-numeric: tabular-nums;
    }
    /* 연혁의 세로선과 같은 문법. 옅은 선 위에 지금 위치만 오렌지로 찬다. */
    & > ul {
      display: grid;
      box-shadow: inset 2px 0 0 #ece7de;
    }
  }
`;

export const IndexItem = styled.button<{ $active: boolean }>`
  position: relative;
  flex: 0 0 auto;
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
  /* 손가락으로 누르는 크기 */
  min-height: 4.6rem;
  padding: 0 1rem;
  font-size: 1.45rem;
  letter-spacing: -0.025em;
  font-weight: ${({ $active }) => ($active ? 700 : 500)};
  color: ${({ $active }) => ($active ? "#17150f" : "#8d877f")};
  transition: color 0.2s ease;

  &::after {
    content: "";
    position: absolute;
    left: 1rem;
    right: 1rem;
    bottom: 0.7rem;
    height: 2px;
    background: #17150f;
    transform: scaleX(${({ $active }) => ($active ? 1 : 0)});
    transform-origin: left center;
    transition: transform 0.36s ${ease};
  }

  @media (min-width: 72rem) {
    display: block;
    width: 100%;
    min-height: 3.4rem;
    padding: 0 0 0 1.6rem;
    text-align: left;
    white-space: normal;

    &::after {
      left: 0;
      right: auto;
      top: 0.5rem;
      bottom: 0.5rem;
      width: 2px;
      height: auto;
      background: #f7941e;
      transform: scaleY(${({ $active }) => ($active ? 1 : 0)});
      transform-origin: center top;
    }
  }

  @media (any-hover: hover) {
    &:hover {
      color: #17150f;
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: -2px;
  }
  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;
