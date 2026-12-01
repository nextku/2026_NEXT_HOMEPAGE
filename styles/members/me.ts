import styled from "styled-components";

import { NARROW, WIDE, poster } from "styles/demoday/base";
import { rise } from "styles/demoday/motion";

/*
 * 내 정보.
 *
 * 맨 위는 "남에게 내가 어떻게 보이는가" 다: 얼굴, 이름, 기수와 직책, 학과, 팀.
 * 그 아래에 고칠 수 있는 것들이 구역으로 이어진다. 넓은 화면에서는 구역의 이름이
 * 왼쪽 단에 서고 내용이 오른쪽에 온다 - 설정 화면에서 눈은 왼쪽 단을 훑어 구역을
 * 찾고, 손은 오른쪽에서 일한다. 왼쪽 단은 이름표일 뿐이라 작고 조용하다.
 */

export const Hero = styled.header`
  display: grid;
  gap: 16px;
  margin-top: 14px;
  padding-bottom: 30px;

  ${WIDE} {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 16px 24px;
    margin-top: 22px;
    padding-bottom: 38px;
  }

  /* "내 정보" 이름표는 온 줄을 쓴다. */
  > p:first-child {
    grid-column: 1 / -1;
  }
  /* 프로필로 가는 단추는 좁은 화면에서도 글자만큼만 넓다. 줄을 다 채우면 저장보다 무거워 보인다. */
  > a {
    justify-self: start;
  }
`;

export const Who = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;

  ${NARROW} {
    gap: 14px;
  }
`;

export const Name = styled.h1`
  ${poster}
  font-size: 32px;
  line-height: 1.16;
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;

  ${WIDE} {
    font-size: 44px;
  }
`;

/* 기수와 직책. 이름 바로 아래에서 이 사람이 누구인지를 끝낸다. */
export const Label = styled.p`
  margin-top: 6px;
  font-size: 15.5px;
  font-weight: 650;
  line-height: 1.5;
`;

/* 학과와 팀. 한 단계 조용하다. */
export const Sub = styled.p`
  margin-top: 2px;
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--ink-2);
  word-break: keep-all;

  a {
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
  }
`;

export const Section = styled.section`
  display: grid;
  gap: 18px;
  padding: 28px 0 32px;
  border-top: 1px solid var(--line);

  &:first-of-type {
    border-top-color: var(--line-strong);
  }

  ${WIDE} {
    grid-template-columns: 196px minmax(0, 1fr);
    gap: 32px;
    padding: 32px 0 38px;
  }
`;

export const Side = styled.div`
  h2 {
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.5;
  }
  p {
    margin-top: 4px;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--ink-3);
    word-break: keep-all;
  }
`;

export const Body = styled.div`
  min-width: 0;
`;

/* 저장 단추와 그 옆의 한마디. 저장했다는 말은 누른 자리 바로 옆에 뜬다. */
export const SaveRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
`;

/* 고칠 수 없는 값들. 이름-값 줄. */
export const Facts = styled.dl`
  margin-top: -14px;

  > div {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    align-items: baseline;
    gap: 10px;
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
  }
  > div:last-child {
    border-bottom: 0;
  }
  dt {
    font-size: 14px;
    color: var(--ink-3);
  }
  dd {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
`;

/* 펼쳐지는 비밀번호 칸. 누른 자리에서 아래로 올라오며 나타난다. */
export const Open = styled.div`
  max-width: 440px;
  ${rise()}
`;

export const Fine = styled.p`
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-2);
  word-break: keep-all;
`;
