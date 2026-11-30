import styled from "styled-components";

/**
 * 파트너 탭의 로고 아래 — 함께 하는 일과 문의.
 *
 * 로고만 있으면 처음 온 회사는 "그래서 무엇을 같이 할 수 있나"와 "누구에게
 * 연락하나"를 알 수 없다. 이번 기수에 실제로 한 일을 종류별로 적고, 그 아래에
 * 연락할 주소를 둔다.
 *
 * 모양은 새로 만들지 않았다. 묶음 제목과 글 크기는 FAQ 탭, 이름을 왼쪽 열에
 * 두는 배치는 연혁 탭과 같다.
 */

export const Block = styled.section`
  margin-top: clamp(7.2rem, 10vw, 12rem);
`;

export const BlockTitle = styled.h3`
  margin: 0 0 clamp(2.4rem, 3vw, 3.2rem);
  font-size: clamp(1.9rem, 2.2vw, 2.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #17150f;
`;

export const Ways = styled.dl`
  display: grid;
  gap: clamp(2.8rem, 3.6vw, 3.6rem);
  margin: 0;
  max-width: 92rem;

  & > div {
    display: grid;
    gap: 0.8rem 3.2rem;
  }
  /* 넓은 화면에서는 이름을 왼쪽 열에 고정한다. 눈이 이름만 따라 내려갈 수 있다. */
  @media (min-width: 48rem) {
    & > div {
      grid-template-columns: 12rem minmax(0, 1fr);
      align-items: baseline;
    }
  }

  & dt {
    margin: 0;
    font-size: clamp(1.65rem, 1.8vw, 1.8rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.45;
    color: #17150f;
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
`;

/** 묶음 아래에 붙는 한 줄. 본문과 같은 크기로 둔다. */
export const Note = styled.p`
  margin: clamp(2.8rem, 3.6vw, 3.6rem) 0 0;
  font-size: clamp(1.5rem, 1.6vw, 1.65rem);
  line-height: 1.8;
  letter-spacing: -0.025em;
  color: #6f695f;
  word-break: keep-all;
  max-width: 62ch;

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
`;

export const Lead = styled(Note)`
  margin-top: 0;
`;

export const MailRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem 2rem;
  margin-top: 2.4rem;
`;

/**
 * 메일 주소. 이 묶음에서 가장 크게 둔다 — 여기까지 읽은 사람이 찾는 것이 이것이다.
 * 누르면 제목과 적을 항목이 미리 들어간 새 메일이 열린다.
 */
export const Mail = styled.a`
  font-size: clamp(2rem, 2.8vw, 2.8rem);
  font-weight: 750;
  letter-spacing: -0.035em;
  line-height: 1.4;
  color: #17150f;
  box-shadow: inset 0 -2px 0 #cfc8bc;
  overflow-wrap: anywhere;

  @media (any-hover: hover) {
    &:hover {
      box-shadow: inset 0 -2px 0 #f7941e;
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 4px;
  }
`;

/** 메일 앱이 없는 컴퓨터에서는 링크가 아무 일도 하지 않는다. 주소를 가져갈 수 있게 한다. */
export const Copy = styled.button`
  /* 손가락으로 누르는 최소 높이 */
  min-height: 4.4rem;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  font: inherit;
  font-size: 1.45rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #6f695f;

  & span {
    box-shadow: inset 0 -1px 0 #cfc8bc;
  }
  @media (any-hover: hover) {
    &:hover {
      color: #17150f;
    }
    &:hover span {
      box-shadow: inset 0 -1px 0 #f7941e;
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 4px;
  }
`;
