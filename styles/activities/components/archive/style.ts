import styled, { css, keyframes } from "styled-components";
import { squircle } from "styles/surface";

/**
 * Archive — 이번 기수가 실제로 한 일과 다녀간 연사
 *
 * 다른 탭은 '무엇을 하는 학회인가' 를 설명한다. 이 탭은 '그래서 이번 학기에
 * 실제로 무엇을 했는가' 를 사진과 날짜로 보여준다. 설명이 아니라 기록이므로
 * 연혁(History)과 같은 문법을 쓴다 — 왼쪽 열에 시점을 고정하고 눈이 그 열을
 * 따라 내려가게 한다. 좌우를 번갈아 뒤집지 않는다. 시간축이 흔들리면 안 된다.
 *
 * 색·모서리·그림자는 styles/activities/shared.ts 와 같은 값을 쓴다.
 */

const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

/** 스크롤로 들어올 때 아래에서 조금 올라온다. Why NEXT 와 같은 값. */
const reveal = css<{ $shown: boolean }>`
  opacity: ${({ $shown }) => ($shown ? 1 : 0)};
  transform: ${({ $shown }) =>
    $shown ? "translate3d(0, 0, 0)" : "translate3d(0, 22px, 0)"};
  transition:
    opacity 0.62s ${ease},
    transform 0.62s ${ease};

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
    transform: none;
    transition: none;
  }
`;

export const Section = styled.section`
  /* 좁은 화면의 사진 줄이 이 여백만큼 바깥으로 나가 화면 끝에 닿는다 */
  --gutter: clamp(2rem, 5vw, 6rem);
  /* 고정 헤더 높이. 가로 목차가 그 바로 아래에 붙는다. */
  --header: 6rem;
  /*
   * 목차를 눌러 이동했을 때 제목 위에 남길 여백. 헤더 높이는 html 의
   * scroll-padding-top 이 이미 빼 주므로 여기서는 가로 목차 몫만 더한다.
   */
  --anchor: 3.6rem;

  @media (min-width: 821px) {
    --header: 10rem;
  }
  @media (min-width: 72rem) {
    --anchor: 3rem;
  }

  width: 100%;
  max-width: 132rem;
  margin: 0 auto;
  padding: clamp(3.2rem, 6vw, 7.2rem) var(--gutter) clamp(6rem, 10vw, 12rem);
`;

/* ------------------------------------------------------------------ */
/* 목차                                                                 */
/* ------------------------------------------------------------------ */

/**
 * 넓은 화면에서는 목차가 왼쪽에 붙어 따라오고 내용이 오른쪽에 온다.
 * 좁은 화면에서는 한 열로 쌓이고 목차는 위에 가로로 눕는다.
 */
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
 * 탭 하나가 화면 여섯 개 분량이라 원하는 항목까지 내려가기가 멀다.
 * 항목 이름을 늘어놓고, 누르면 그 자리로 간다. 지금 읽는 곳은 표시해 둔다.
 *
 * 좁은 화면: 헤더 아래에 붙는 가로 줄. 옆으로 넘겨 고른다.
 * 넓은 화면: 달별로 묶은 세로 목록. 달 표시를 겸하므로 본문의 달 열은 숨긴다.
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

/* ------------------------------------------------------------------ */
/* 한 학기의 기록                                                       */
/* ------------------------------------------------------------------ */

export const Months = styled.div`
  display: grid;
  gap: clamp(5.6rem, 8vw, 9.6rem);
`;

export const Month = styled.section`
  display: grid;
  gap: 2.4rem;
  min-width: 0;

  @media (min-width: 48rem) {
    grid-template-columns: 8rem minmax(0, 1fr);
    gap: clamp(2rem, 3vw, 4rem);
    align-items: start;
  }
  /* 넓은 화면에서는 왼쪽 목차가 달을 보여주므로 이 열을 접는다 */
  @media (min-width: 72rem) {
    display: block;
  }
`;

export const MonthLabel = styled.div`
  font-size: clamp(2.2rem, 2.6vw, 2.8rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.25;
  color: #17150f;
  font-variant-numeric: tabular-nums;

  /*
   * 한 달 안에 항목이 여러 개라 스크롤하면 달 표시가 금방 화면 밖으로 나간다.
   * 그 달을 읽는 동안에는 붙어 있게 한다. 좁은 화면에서는 달이 항목 위에 오므로
   * 붙이면 사진을 가린다.
   */
  @media (min-width: 48rem) {
    position: sticky;
    top: calc(var(--header) + 6.4rem);
  }
  @media (min-width: 72rem) {
    display: none;
  }
`;

export const Entries = styled.div`
  display: grid;
  gap: clamp(5.2rem, 7vw, 8rem);
  min-width: 0;
`;

export const Entry = styled.article<{ $shown: boolean }>`
  min-width: 0;
  scroll-margin-top: var(--anchor);
  ${reveal}

  /*
   * 글과 사진을 나란히 두는 것은 폭이 충분할 때만. 중간 폭에서 나누면
   * 작은 사진 두 장이 우표만 해진다.
   */
  @media (min-width: 72rem) {
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    gap: 2.8rem clamp(3.2rem, 4vw, 5.6rem);
    align-items: start;
  }
`;

export const Copy = styled.div`
  min-width: 0;
`;

/**
 * 항목 머리의 사선 세 개.
 *
 * 학회 인스타그램 카드뉴스가 제목 위에 늘 붙이는 표시다. 굵은 제목 아래 회색
 * 날짜만 두면 어디서나 보는 목록이 된다. 카드뉴스와 같은 표시를 써서 '그 게시물의
 * 이 항목' 으로 읽히게 한다. 오렌지는 여기 한 군데만 쓴다.
 */
export const Slashes = styled.svg`
  display: block;
  width: 2.6rem;
  height: 1.2rem;
  margin-bottom: 1.4rem;
  fill: #f7941e;
`;

export const Title = styled.h3`
  margin: 0 0 1rem;
  font-size: clamp(2.5rem, 3vw, 3.2rem);
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.25;
  color: #17150f;
  word-break: keep-all;
`;

/**
 * 날짜와 장소.
 *
 * 날짜는 기록의 뼈대라 연하게 죽이지 않는다. 본문과 같은 먹색에 숫자 폭을
 * 고정하고, 장소만 한 단계 연하게 둔다. 둘 사이는 카드뉴스처럼 가는 세로선.
 */
export const Meta = styled.p`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4rem 1.1rem;
  margin: 0 0 1.8rem;
  font-size: 1.4rem;
  letter-spacing: 0.01em;
  font-variant-numeric: tabular-nums;

  & time {
    font-weight: 650;
    color: #17150f;
  }
  & span {
    display: inline-flex;
    align-items: center;
    gap: 1.1rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: #8d877f;
  }
  & span::before {
    content: "";
    width: 1px;
    height: 1.1em;
    background: #cfc8bc;
  }
`;

export const Body = styled.p`
  margin: 0;
  font-size: clamp(1.45rem, 1.5vw, 1.6rem);
  line-height: 1.8;
  letter-spacing: -0.025em;
  color: #7d766c;
  word-break: keep-all;
  max-width: 42ch;
`;

/**
 * 숫자로 말할 수 있는 결과.
 *
 * 본문에 묻어 두면 읽히지 않는다. 숫자만 크게 꺼내고 설명은 아래에 작게 둔다.
 * 색은 쓰지 않는다. 크기와 굵기로 충분하다.
 */
export const Figure = styled.div`
  margin-top: 2.2rem;

  /* 숫자 안에도 span 이 있어서 바로 아래 자식만 고른다 */
  & > strong {
    display: block;
    font-size: clamp(2.8rem, 3.6vw, 3.8rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1.15;
    color: #17150f;
    font-variant-numeric: tabular-nums;
  }
  & > span {
    display: block;
    margin-top: 0.8rem;
    font-size: 1.4rem;
    line-height: 1.7;
    letter-spacing: -0.02em;
    color: #8d877f;
    word-break: keep-all;
    max-width: 38ch;
  }
`;

/**
 * 사진 세 장.
 *
 * 좁은 화면에서는 옆으로 넘기는 줄이다. 첫 장을 82% 로 두어 다음 장이 조금
 * 보이게 한다 — 넘길 수 있다는 것을 화살표 없이 알린다. 줄은 섹션 여백만큼
 * 바깥으로 나가 화면 끝까지 닿는다.
 *
 * 넓어지면 큰 사진 하나와 작은 사진 둘로 맞물린다. 큰 사진이 3:2 가 되도록
 * 열 비율과 전체 비율을 맞췄다. 단체 사진이 대부분 가로로 길어서 정사각형에
 * 가까우면 양 끝 사람이 잘린다.
 */
export const Shots = styled.div`
  display: flex;
  gap: 0.8rem;
  margin-top: 2.4rem;
  margin-inline: calc(var(--gutter) * -1);
  padding: 0 var(--gutter);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: var(--gutter);
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (min-width: 48rem) {
    display: grid;
    grid-template-columns: minmax(0, 2.1fr) minmax(0, 1fr);
    grid-template-rows: repeat(2, minmax(0, 1fr));
    aspect-ratio: 2.2 / 1;
    margin-inline: 0;
    padding: 0;
    overflow: visible;
  }

  /* 사선 표시 높이만큼 내려 사진 윗선을 제목 윗선에 맞춘다 */
  @media (min-width: 72rem) {
    margin-top: 2.6rem;
  }
`;

/**
 * 사진에는 그림자를 두지 않는다. 다른 탭의 이미지는 한 장씩 떨어져 있어 떠 있는
 * 카드가 어울리지만, 여기는 세 장이 한 묶음이다. 장마다 그림자를 주면 묶음이
 * 아니라 카드 세 개가 되고, 모서리도 크게 굴리면 사진보다 틀이 먼저 보인다.
 * 좁은 간격과 작은 모서리로 한 장의 인화지처럼 붙여 둔다.
 */
export const Shot = styled.button<{ $lead?: boolean }>`
  appearance: none;
  display: block;
  position: relative;
  flex: 0 0 82%;
  aspect-ratio: 3 / 2;
  margin: 0;
  padding: 0;
  border: 0;
  /* 누르면 크게 열린다 */
  cursor: zoom-in;
  overflow: hidden;
  background: #f4f1ea;
  scroll-snap-align: start;
  ${squircle(10)}

  & img {
    object-fit: cover;
    transition: transform 0.9s ${ease};
  }

  @media (min-width: 48rem) {
    flex: none;
    aspect-ratio: auto;

    ${({ $lead }) =>
      $lead &&
      css`
        grid-row: 1 / span 2;
      `}
  }

  /* 커서를 올리면 사진이 틀 안에서 아주 조금 다가온다 */
  @media (any-hover: hover) {
    &:hover img {
      transform: scale(1.035);
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    & img {
      transition: none;
    }
    &:hover img {
      transform: none;
    }
  }
`;

/**
 * 함께한 곳의 로고.
 *
 * 받은 로고가 전부 어두운 바탕용(흰 글자)이다. 밝은 바탕에 맞추려고 색을
 * 뒤집으면 남의 로고를 변형하게 되므로, 로고에 맞춰 바탕을 어둡게 깐다.
 * 로고가 두 개뿐일 때 화면 폭을 다 쓰면 검은 띠만 남으니 내용만큼만 차지한다.
 */
export const Partners = styled.div`
  display: grid;
  gap: clamp(1.8rem, 2.4vw, 2.4rem);
  width: fit-content;
  max-width: 100%;
  padding: clamp(2rem, 3vw, 2.8rem) clamp(2rem, 3vw, 3.2rem);
  margin-top: 2rem;
  background: #131210;
  ${squircle(14)}

  @media (min-width: 48rem) {
    margin-top: 2.4rem;
  }
  @media (min-width: 72rem) {
    grid-column: 1 / -1;
    margin-top: 0;
  }

  & small {
    display: block;
    margin-bottom: 1.2rem;
    font-size: 1.25rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.56);
  }
  /* 로고 높이는 em 으로 받는다. 좁은 화면에서는 여기 글자 크기만 줄이면 된다. */
  & ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1.6rem 2.6rem;
    font-size: 0.82rem;
  }
  @media (min-width: 48rem) {
    & ul {
      gap: 2rem 3.6rem;
      font-size: 1rem;
    }
  }
  & li {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  & img {
    display: block;
    width: auto;
    max-width: 100%;
    object-fit: contain;
  }
`;

/**
 * 기록의 끝 — 지금 준비하고 있는 데모데이.
 *
 * 데모데이 소개 자료의 표지를 그대로 가져온다. 'SHIP' 의 I 자리에 로켓이 서 있는
 * 그 그림이 컨셉 전부라서, 글자로 다시 풀어 쓰면 오히려 약해진다. 그림은 그대로
 * 두고 옆에 확정된 것만 적는다.
 *
 * 바탕색은 그림 가장자리의 밤하늘 색이다. 그림 끝을 그 색으로 흐려 이음매를 없앤다.
 */
export const Ship = styled.div`
  scroll-margin-top: var(--anchor);
  display: grid;
  overflow: hidden;
  background: #03050f;
  color: #fff;
  ${squircle(14)}

  @media (min-width: 48rem) {
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    align-items: center;
  }
`;

export const ShipArt = styled.div`
  position: relative;
  /* 잘라낸 그림의 원본 비율 1262 x 915 */
  aspect-ratio: 1262 / 915;
  -webkit-mask-image: linear-gradient(to bottom, #000 80%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 80%, transparent 100%);

  & img {
    object-fit: cover;
  }

  @media (min-width: 48rem) {
    -webkit-mask-image: linear-gradient(to right, #000 78%, transparent 100%);
    mask-image: linear-gradient(to right, #000 78%, transparent 100%);
  }
`;

export const ShipCopy = styled.div`
  min-width: 0;
  padding: 0.8rem 2.4rem 3.2rem;

  @media (min-width: 48rem) {
    padding: clamp(2.4rem, 3vw, 4rem) clamp(2.4rem, 3vw, 4rem)
      clamp(2.4rem, 3vw, 4rem) 0.8rem;
  }

  & small {
    display: block;
    margin-bottom: 1rem;
    font-size: 1.3rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.56);
  }
  /* 자료에서 '출항' 만 오렌지다. 그대로 따른다. */
  & strong {
    display: block;
    font-size: clamp(3.2rem, 4vw, 4.4rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1.15;
    color: #f7941e;
  }
  & p {
    margin: 1rem 0 0;
    font-size: clamp(1.5rem, 1.6vw, 1.7rem);
    line-height: 1.6;
    letter-spacing: -0.025em;
    color: rgba(255, 255, 255, 0.88);
    word-break: keep-all;
    /* 자료와 같은 자리에서 끊는다: '…내보내는 / 사람들의 무대' */
    max-width: 12.5em;
    text-wrap: balance;
  }
  & dl {
    display: grid;
    gap: 0.8rem;
    margin: clamp(2rem, 2.6vw, 2.8rem) 0 0;
  }
  & dl > div {
    display: grid;
    grid-template-columns: 8rem minmax(0, 1fr);
    align-items: baseline;
  }
  & dt {
    font-size: 1.3rem;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.5);
  }
  & dd {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
    letter-spacing: -0.025em;
    font-variant-numeric: tabular-nums;
  }
  & a {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 4.4rem;
    margin-top: 1.6rem;
    font-size: 1.5rem;
    font-weight: 600;
    letter-spacing: -0.025em;
    color: #fff;
  }
  & a span {
    box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.36);
    transition: box-shadow 0.18s ease;
  }
  & a svg {
    width: 1.5rem;
    height: 1.5rem;
    transition: transform 0.22s ${ease};
  }

  @media (any-hover: hover) {
    & a:hover span {
      box-shadow: inset 0 -1px 0 #f7941e;
    }
    & a:hover svg {
      transform: translateX(4px);
    }
  }
  & a:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 4px;
  }
`;

/* ------------------------------------------------------------------ */
/* 연사                                                                 */
/* ------------------------------------------------------------------ */

/** 탭 안의 두 번째 머리말. 위 기록과 충분히 띄운다. */
export const SpeakersIntro = styled.div`
  scroll-margin-top: var(--anchor);
  max-width: 56rem;
  margin: clamp(9.6rem, 14vw, 16rem) 0 clamp(4rem, 6vw, 6rem);

  & h2 {
    margin: 0 0 1.2rem;
    font-size: clamp(2.4rem, 3.4vw, 3.6rem);
    font-weight: 800;
    letter-spacing: -0.035em;
    line-height: 1.25;
    color: #17150f;
    text-wrap: balance;
  }
  & p {
    margin: 0;
    font-size: clamp(1.5rem, 1.6vw, 1.7rem);
    line-height: 1.75;
    letter-spacing: -0.025em;
    color: #7d766c;
    word-break: keep-all;
  }
`;

/** 기수 표시. '15기' 와 그 옆의 시기. */
export const Cohort = styled.h3`
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin: 0 0 2.4rem;
  font-size: clamp(1.9rem, 2.2vw, 2.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #17150f;
  font-variant-numeric: tabular-nums;

  & small {
    font-size: 1.4rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: #8d877f;
  }
`;

/* 이번 기수 연사 — 큰 무대 하나와 목록. 동작은 Speakers.tsx 에 적혀 있다. */

/** 새 사진이 오른쪽에서 닦이듯 들어온다 */
const wipe = keyframes`
  from { clip-path: inset(0 0 0 100%); }
  to { clip-path: inset(0 0 0 0); }
`;
/** 들어온 사진은 조금 당겨진 채로 시작해 머무는 동안 천천히 물러난다 */
const pullBack = keyframes`
  from { transform: scale(1.08); }
  to { transform: scale(1); }
`;
const rise = keyframes`
  from { opacity: 0; transform: translate3d(0, 10px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
`;
const fillDown = keyframes`
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
`;

export const Showcase = styled.div`
  display: grid;
  gap: 2.8rem;

  @media (min-width: 64rem) {
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
    gap: clamp(4rem, 5vw, 6.4rem);
    align-items: start;
  }
`;

/** 무대. 누르면 그 연사의 사진을 뷰어로 연다. */
export const Stage = styled.button`
  appearance: none;
  display: block;
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  margin: 0;
  padding: 0;
  border: 0;
  overflow: hidden;
  background: #131210;
  cursor: zoom-in;
  ${squircle(10)}

  /* 가로로 넓게 쓰는 구간에서는 4:3 이 화면 하나를 다 차지한다 */
  @media (min-width: 48rem) and (max-width: 63.99rem) {
    aspect-ratio: 16 / 9;
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 3px;
  }
`;

/**
 * 연사마다 한 겹씩 겹쳐 둔다. 지금 사람(on)이 맨 위에서 닦이며 들어오고,
 * 방금 사람(under)은 그 아래에 그대로 깔려 있다가 다 덮이면 가려진다.
 * 나머지는 숨긴다. 미리 겹쳐 두므로 바뀔 때 사진을 새로 받느라 비는 일이 없다.
 */
export const StageLayer = styled.span<{ $state: "on" | "under" | "off" }>`
  position: absolute;
  inset: 0;
  display: block;

  & img {
    object-fit: cover;
  }

  ${({ $state }) =>
    $state === "on"
      ? css`
          z-index: 2;
          animation: ${wipe} 1.05s cubic-bezier(0.7, 0, 0.2, 1) both;

          & img {
            animation: ${pullBack} 6.4s cubic-bezier(0.16, 1, 0.3, 1) both;
          }
        `
      : $state === "under"
        ? css`
            z-index: 1;
          `
        : css`
            visibility: hidden;
          `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    & img {
      animation: none;
    }
  }
`;

/** 회사 마크. 흰 바탕 아이콘도 있어 옅은 테두리로 경계를 준다. */
const mark = css`
  display: inline-block;
  width: 1.5em;
  height: 1.5em;
  margin-right: 0.5em;
  vertical-align: -0.38em;
  border-radius: 0.36em;
  box-shadow: 0 0 0 1px rgba(23, 21, 15, 0.1);
`;

export const StageText = styled.div`
  min-width: 0;
  margin-top: 1.8rem;
  /* 사진이 반쯤 들어왔을 때 글이 따라 올라온다 */
  animation: ${rise} 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;

  & small {
    display: block;
    margin-bottom: 0.6rem;
    font-size: 1.3rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #8d877f;
    font-variant-numeric: tabular-nums;
  }
  & h4 {
    margin: 0 0 0.8rem;
    font-size: clamp(2rem, 2.3vw, 2.4rem);
    font-weight: 750;
    letter-spacing: -0.035em;
    line-height: 1.35;
    color: #17150f;
    word-break: keep-all;
  }
  & h4 img {
    ${mark}
  }
  & p {
    margin: 0;
    /* 사람마다 줄 수가 달라도 아래 내용이 들썩이지 않게 두 줄 높이를 잡아 둔다 */
    min-height: 3.5em;
    font-size: clamp(1.45rem, 1.5vw, 1.6rem);
    line-height: 1.75;
    letter-spacing: -0.025em;
    color: #7d766c;
    word-break: keep-all;
    max-width: 46ch;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Picks = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
`;

export const PickThumb = styled.span<{ $on: boolean }>`
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #f4f1ea;
  ${squircle(8)}
  opacity: ${({ $on }) => ($on ? 1 : 0.6)};
  transition: opacity 0.4s ease;

  & img {
    object-fit: cover;
  }
`;

export const Pick = styled.button<{ $on: boolean }>`
  appearance: none;
  position: relative;
  display: grid;
  grid-template-columns: 8.8rem minmax(0, 1fr);
  align-items: center;
  gap: 1.6rem;
  width: 100%;
  margin: 0;
  padding: 1.2rem 0 1.2rem 1.8rem;
  border: 0;
  background: none;
  font: inherit;
  text-align: left;
  cursor: pointer;

  & small {
    display: block;
    margin-bottom: 0.4rem;
    font-size: 1.3rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #8d877f;
    font-variant-numeric: tabular-nums;
  }
  & strong {
    display: block;
    font-size: clamp(1.6rem, 1.8vw, 1.8rem);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.35;
    color: ${({ $on }) => ($on ? "#17150f" : "#8d877f")};
    transition: color 0.4s ease;
    word-break: keep-all;
  }
  & strong img {
    ${mark}
  }

  @media (any-hover: hover) {
    &:hover strong {
      color: #17150f;
    }
    &:hover ${PickThumb} {
      opacity: 1;
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: -2px;
  }
`;

/** 줄 왼쪽의 가는 선. 목차의 선과 같은 문법이다. */
export const PickBar = styled.span`
  position: absolute;
  left: 0;
  top: 1.2rem;
  bottom: 1.2rem;
  width: 2px;
  overflow: hidden;
  background: #ece7de;
`;

/**
 * 진행선. 다 차면 다음 사람으로 넘어간다(넘기는 것은 이 애니메이션의 끝이다).
 * 자동이 꺼진 뒤에는 가득 찬 채로 '지금 이 사람' 만 표시한다.
 */
export const PickFill = styled.span<{
  $ms: number;
  $auto: boolean;
  $running: boolean;
}>`
  position: absolute;
  inset: 0;
  background: #f7941e;
  transform-origin: center top;

  ${({ $auto, $ms, $running }) =>
    $auto &&
    css`
      animation: ${fillDown} ${$ms}ms linear both;
      animation-play-state: ${$running ? "running" : "paused"};
    `}
`;

/** 지난 기수들. 사진 없이 이름만 흐르게 둔다. */
export const Past = styled.div`
  scroll-margin-top: var(--anchor);
  display: grid;
  gap: clamp(4rem, 5vw, 5.6rem);
  margin-top: clamp(6.4rem, 9vw, 9.6rem);
`;

export const PastRow = styled.section`
  min-width: 0;
`;

export const Portraits = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2.4rem 1.6rem;
  max-width: 76rem;

  @media (min-width: 36rem) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 2.4rem;
  }

  & li {
    min-width: 0;
  }
`;

export const Portrait = styled.div`
  position: relative;
  width: 100%;
  max-width: 14rem;
  aspect-ratio: 1;
  margin-bottom: 1.2rem;
  overflow: hidden;
  background: #f4f1ea;
  ${squircle(10)}

  & img {
    object-fit: cover;
  }
`;

/** 소속은 연하게, 이름은 진하게. 한 사람이 한 덩어리로 줄바꿈된다. */
export const Person = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.6rem;
  font-size: clamp(1.45rem, 1.5vw, 1.6rem);
  line-height: 1.6;
  letter-spacing: -0.025em;
  color: #17150f;
  font-weight: 650;
  word-break: keep-all;

  & em {
    font-style: normal;
    font-weight: 500;
    color: #8d877f;
  }
`;

export const Names = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem clamp(2rem, 3vw, 3.6rem);
  max-width: 104rem;
`;

export const Footnote = styled.p`
  margin: clamp(3.2rem, 4vw, 4rem) 0 0;
  font-size: 1.3rem;
  line-height: 1.7;
  letter-spacing: -0.02em;
  color: #a39d94;
  word-break: keep-all;
`;
