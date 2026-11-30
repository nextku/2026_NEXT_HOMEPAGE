import styled from "styled-components";

/**
 * 커리큘럼 그림 아래의 글.
 *
 * 그림 속 글자는 폰 화면에서 3~4px 로 줄어 읽을 수 없고, 검색엔진과 AI 검색은
 * 그림 안의 글자를 읽지 못한다. 그림에 있는 내용을 같은 순서로 글자로 다시 적는다.
 * 새로 지은 내용은 없다. 그림(2026curriculum-vertical)을 바꾸면 여기도 고친다.
 */
export const Outline = styled.div`
  max-width: 86rem;
  margin: clamp(5.6rem, 8vw, 9rem) auto 0;
  display: grid;
  gap: clamp(4.4rem, 5vw, 5.6rem) clamp(3.2rem, 4vw, 5.6rem);

  /* 그림과 같은 배치: 창업 세션, 가운데 흐름, 개발 세션 */
  @media (min-width: 60rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: start;
  }
`;

export const Block = styled.section`
  min-width: 0;

  & h3 {
    margin: 0 0 0.6rem;
    font-size: clamp(1.9rem, 2.2vw, 2.3rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #17150f;
  }
  & > p {
    margin: 0 0 2.4rem;
    font-size: clamp(1.45rem, 1.5vw, 1.55rem);
    line-height: 1.7;
    letter-spacing: -0.025em;
    color: #7d766c;
    word-break: keep-all;
  }
`;

/** 차례가 있는 목록. 번호는 글자보다 연하게 둔다. */
export const Steps = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
  display: grid;
  gap: 1rem;

  & li {
    counter-increment: step;
    display: grid;
    grid-template-columns: 2.6rem minmax(0, 1fr);
    font-size: clamp(1.5rem, 1.6vw, 1.6rem);
    line-height: 1.6;
    letter-spacing: -0.025em;
    color: #3f3a33;
    word-break: keep-all;
  }
  & li::before {
    content: counter(step, decimal-leading-zero);
    font-size: 1.3rem;
    font-weight: 600;
    line-height: 1.85;
    color: #a09a91;
    font-variant-numeric: tabular-nums;
  }
`;

/** 묶음 이름과 그 안의 기술들. */
export const Stacks = styled.dl`
  margin: 0;
  display: grid;
  gap: 1.8rem;

  & dt {
    margin: 0 0 0.3rem;
    font-size: 1.4rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #17150f;
  }
  & dd {
    margin: 0;
    font-size: clamp(1.5rem, 1.6vw, 1.6rem);
    line-height: 1.7;
    letter-spacing: -0.025em;
    color: #3f3a33;
    word-break: keep-all;
  }
`;
