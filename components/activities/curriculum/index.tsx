import React from "react";
import Image from "next/image";
import * as A from "styles/activities/shared";
import * as S from "styles/activities/components/curriculum/style";
import CurriculumImg from "public/images/activities/curriculum/2026curriculum-vertical.webp";

/**
 * 커리큘럼 탭.
 *
 * 이전에는 오렌지 소제목 + 본문이 이미지 위에 따로 놓여 다른 탭과 형태가 달랐다.
 * 다른 탭과 같은 인트로 구조로 맞추고, 이미지는 공통 표면(모서리·그림자)을 쓴다.
 * 문구는 그대로 둔다.
 *
 * 그림 아래에 같은 내용을 글자로 한 번 더 적는다. 폰에서는 그림 속 글자가 너무
 * 작고, 검색엔진은 그림을 읽지 못한다. 아래 세 목록은 그림에서 옮긴 것이다.
 *
 * 한 군데만 그림과 다르다. 그림에는 '프로덕트 데이' 로 적혀 있지만 지금은 그 자리에
 * 기업과제를 한다. 글은 실제 진행에 맞췄다. 그림 파일을 새로 받으면 이 설명을 지운다.
 */

/** 창업 세션. 그림 왼쪽 열의 순서 그대로. */
const STARTUP = [
  "Why Startup?",
  "Figma",
  "린스타트업 강연",
  "디커플링 & 문제정의 세션",
  "돈굴돈굴 발표 + 시상식",
  "린스타트업 발표 + 시상식",
  "KPI 세션",
  "기업과제 발표",
  "팀 빌딩 세션",
  "홈커밍데이",
  "연합 네트워킹 나이트",
];

/** 한 기수 동안 이어지는 프로젝트와 행사. 그림 가운데 화살표의 순서. */
const FLOW = [
  "연사 초청 강연",
  "돈굴돈굴",
  "린스타트업 스프린트",
  "아이디어 해커톤",
  "기업과제",
  "최종 데모데이",
];

/** 개발 세션. 그림 오른쪽 열의 묶음 그대로. */
const DEV: { name: string; items: string }[] = [
  {
    name: "웹/앱 개발 · 협업",
    items: "HTML / CSS / JS, React, TypeScript, Git, React Native · Expo",
  },
  {
    name: "백엔드 · 인프라",
    items: "Supabase, DB · SQL, API, 웹 · 앱 · 서버 배포",
  },
  { name: "AI 기능 개발", items: "LLM API, RAG, Vector DB, Tool Calling" },
  {
    name: "에이전틱 코딩",
    items: "AI Agent, PRD · 스펙, MCP / Skill, Context 관리, 하네스 엔지니어링",
  },
];

export default function Curriculum() {
  return (
    <A.Section className="mount">
      <A.Intro>
        <h2>개발 · 창업 경험이 전혀 없더라도</h2>
        <p>
          6개월간의 활동을 통해 기본적인 개발 능력을 갖춘 창업자로 성장합니다.
        </p>
      </A.Intro>

      {/* 옆에 글이 없는 단독 이미지라 격자를 쓰지 않는다. */}
      <A.MediaSolo $ratio="2160 / 2700">
        <Image
          src={CurriculumImg}
          alt="2026 커리큘럼. 창업 세션, 개발 세션, 그리고 돈굴돈굴부터 최종 데모데이까지 이어지는 프로젝트. 같은 내용이 아래에 글로 있습니다."
          fill
          sizes="(max-width: 56rem) 100vw, 760px"
          style={{ objectFit: "contain" }}
          priority
        />
      </A.MediaSolo>

      <S.Outline>
        <S.Block>
          <h3>창업 세션</h3>
          <p>실전 창업가를 위한 First Step: 아이디어에서 실행까지</p>
          <S.Steps>
            {STARTUP.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </S.Steps>
        </S.Block>

        <S.Block>
          <h3>프로젝트와 행사</h3>
          <p>돈굴돈굴부터 최종 데모데이까지 이어지는 순서</p>
          <S.Steps>
            {FLOW.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </S.Steps>
        </S.Block>

        <S.Block>
          <h3>개발 세션</h3>
          <p>코딩부터 AI 에이전트 지휘까지, 직접 만들고 배포하는 6개월</p>
          <S.Stacks>
            {DEV.map(({ name, items }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{items}</dd>
              </div>
            ))}
          </S.Stacks>
        </S.Block>
      </S.Outline>
    </A.Section>
  );
}
