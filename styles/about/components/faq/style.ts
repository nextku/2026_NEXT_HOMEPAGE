import styled from "styled-components";

/**
 * 자주 묻는 질문.
 *
 * 접었다 펴는 목록으로 만들지 않는다. 답을 숨기면 훑어보는 사람이 원하는 답을
 * 찾으려고 하나씩 눌러 봐야 하고, 검색엔진과 AI 는 접힌 글을 덜 중요하게 본다.
 * 질문과 답을 전부 펼쳐 두고 간격과 굵기로만 나눈다.
 */

export const Groups = styled.div`
  display: grid;
  gap: clamp(5.6rem, 7vw, 8rem);
`;

export const GroupTitle = styled.h3`
  margin: 0 0 clamp(2.4rem, 3vw, 3.2rem);
  font-size: clamp(1.9rem, 2.2vw, 2.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #17150f;
`;

export const List = styled.dl`
  display: grid;
  gap: clamp(2.8rem, 3.6vw, 3.6rem);
  margin: 0;

  & dt {
    margin: 0 0 0.8rem;
    font-size: clamp(1.65rem, 1.8vw, 1.8rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.45;
    color: #17150f;
    word-break: keep-all;
  }
  & dd {
    margin: 0;
    font-size: clamp(1.5rem, 1.6vw, 1.65rem);
    line-height: 1.8;
    letter-spacing: -0.025em;
    color: #6f695f;
    word-break: keep-all;
    max-width: 62ch;
  }
  & dd a {
    color: #17150f;
    font-weight: 600;
    box-shadow: inset 0 -1px 0 #cfc8bc;
  }

  @media (any-hover: hover) {
    & dd a:hover {
      box-shadow: inset 0 -1px 0 #f7941e;
    }
  }
`;
