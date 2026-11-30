import styled from "styled-components";

/**
 * 화면에는 보이지 않고 화면 읽기 도구와 검색엔진만 읽는 글.
 *
 * 탭 페이지들은 보이는 제목이 "안녕하세요, NEXT입니다" 같은 인사말이라, 그 페이지가
 * 무엇에 관한 것인지(연혁, 14기 학회원 …)를 말하는 제목이 따로 없었다. 주제를
 * 말하는 제목을 이 방식으로 한 줄 둔다. 홈의 첫 제목도 같은 방식이다.
 *
 * 기본은 span 이다. 제목으로 쓸 때는 as="h1" 처럼 태그를 바꾼다.
 */
export const SrOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;
