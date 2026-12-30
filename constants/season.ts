import type { StaticImageData } from "next/image";

import dongul1 from "public/images/activities/season15/dongul-1.jpg";
import dongul2 from "public/images/activities/season15/dongul-2.jpg";
import dongul3 from "public/images/activities/season15/dongul-3.jpg";
import mt1 from "public/images/activities/season15/mt-1.jpg";
import mt2 from "public/images/activities/season15/mt-2.jpg";
import mt3 from "public/images/activities/season15/mt-3.jpg";
import lean1 from "public/images/activities/season15/lean-1.jpg";
import lean2 from "public/images/activities/season15/lean-2.jpg";
import lean3 from "public/images/activities/season15/lean-3.jpg";
import hackathon1 from "public/images/activities/season15/hackathon-1.jpg";
import hackathon2 from "public/images/activities/season15/hackathon-2.jpg";
import hackathon3 from "public/images/activities/season15/hackathon-3.jpg";
import corp1 from "public/images/activities/season15/corp-1.jpg";
import corp2 from "public/images/activities/season15/corp-2.jpg";
import corp3 from "public/images/activities/season15/corp-3.jpg";
import night1 from "public/images/activities/season15/night-1.jpg";
import night2 from "public/images/activities/season15/night-2.jpg";
import night3 from "public/images/activities/season15/night-3.jpg";
import speaker1 from "public/images/activities/season15/speaker-1.jpg";
import speaker2 from "public/images/activities/season15/speaker-2.jpg";
import speaker3 from "public/images/activities/season15/speaker-3.jpg";
import speaker4 from "public/images/activities/season15/speaker-4.jpg";
import speaker5 from "public/images/activities/season15/speaker-5.jpg";
import speaker6 from "public/images/activities/season15/speaker-6.jpg";
import speaker7 from "public/images/activities/season15/speaker-7.jpg";
import speaker1b from "public/images/activities/season15/speaker-1b.jpg";
import speaker1c from "public/images/activities/season15/speaker-1c.jpg";
import speaker2c from "public/images/activities/season15/speaker-2c.jpg";
import speaker3b from "public/images/activities/season15/speaker-3b.jpg";
import speaker3c from "public/images/activities/season15/speaker-3c.jpg";
import speaker4b from "public/images/activities/season15/speaker-4b.jpg";
import speaker4c from "public/images/activities/season15/speaker-4c.jpg";
import speaker5b from "public/images/activities/season15/speaker-5b.jpg";
import speaker5c from "public/images/activities/season15/speaker-5c.jpg";
import speaker6b from "public/images/activities/season15/speaker-6b.jpg";
import speaker6c from "public/images/activities/season15/speaker-6c.jpg";
import speaker7b from "public/images/activities/season15/speaker-7b.jpg";
import speaker7c from "public/images/activities/season15/speaker-7c.jpg";

import shipArt from "public/images/activities/season15/ship.jpg";

import gen14Vacatio from "public/images/activities/speakers/gen14-vacatio.png";
import gen14Modoodoc from "public/images/activities/speakers/gen14-modoodoc.png";
import gen14Scatterlab from "public/images/activities/speakers/gen14-scatterlab.png";
import gen14Myrealtrip from "public/images/activities/speakers/gen14-myrealtrip.png";

/**
 * 이번 기수가 실제로 한 일.
 *
 * 홈의 사진 띠와 ACTIVITIES 의 Archive 탭이 같은 값을 본다. 각자 들고 있으면
 * 기수가 바뀔 때 한쪽만 고치게 된다(constants/recruit.ts 와 같은 이유).
 *
 * 기수가 바뀌면 이 파일과 public/images/activities/season{N} 의 사진만 바꾼다.
 * 지난 기수의 연사는 지우지 않고 PAST_SPEAKERS 맨 위에 한 줄로 내려 적는다.
 *
 * 문구의 출처는 학회 인스타그램에 올린 카드뉴스다. 거기 적히지 않은 사실은
 * 여기에도 적지 않는다.
 */
export const SEASON = {
  generation: 15,
  /** 화면에 보여줄 학기 */
  term: "2026년 2학기",
  instagram: "https://www.instagram.com/next_koreauniv/",
} as const;

export type SeasonPhoto = {
  src: StaticImageData;
  alt: string;
};

/**
 * 로고는 next/image 로 들여오지 않고 경로로 둔다. 스무 개 남짓이라 하나씩 import
 * 하면 이 파일 절반이 import 문이 된다. 크기는 자리를 미리 잡는 데 쓴다.
 * 전부 어두운 바탕용(흰 글자) 파일이다.
 */
export type SeasonLogo = { src: string; alt: string; w: number; h: number };

const LOGO_DIR = "/images/activities/season15/logos";
const logo = (file: string, alt: string, w: number, h: number): SeasonLogo => ({
  src: `${LOGO_DIR}/${file}.png`,
  alt,
  w,
  h,
});

export type SeasonEntry = {
  id: string;
  /** 타임라인 왼쪽 열에 묶이는 달 */
  month: string;
  title: string;
  /** 목차에 쓸 짧은 이름. 제목이 길 때만 적는다. */
  short?: string;
  /** 날짜. 연도는 SEASON.term 에 있으므로 월.일만 적는다. */
  when: string;
  where?: string;
  body: string;
  /** 숫자로 말할 수 있는 결과가 있을 때만 */
  figure?: { value: string; label: string };
  /** 함께한 곳. 묶음마다 이름표가 붙는다. */
  partners?: { label: string; logos: SeasonLogo[] }[];
  /** 첫 장이 대표 사진이다. 홈의 사진 띠도 첫 장을 쓴다. */
  photos: SeasonPhoto[];
};

export const SEASON_LOG: SeasonEntry[] = [
  {
    id: "dongul",
    month: "9월",
    title: "돈굴돈굴",
    when: "9.2 – 9.23",
    body: "팀별 10만 원으로 3주 동안 직접 수익을 내는 프로젝트입니다. 5개 팀이 아이템 선정부터 가격, 홍보, 판매까지 직접 했고 마지막 날 결과를 발표했습니다.",
    figure: {
      value: "₩31,939,217",
      label: "5개 팀 총매출. 초기 자본 50만 원의 약 64배",
    },
    photos: [
      { src: dongul1, alt: "돈굴돈굴 최종 발표를 마친 15기 단체 사진" },
      { src: dongul2, alt: "돈굴돈굴 대상을 받은 팀" },
      { src: dongul3, alt: "돈굴돈굴 성과를 발표하는 팀" },
    ],
  },
  {
    id: "mt",
    month: "9월",
    title: "MT",
    when: "9.19 – 9.20",
    where: "대성리",
    body: "대성리로 1박 2일 MT를 다녀왔습니다. 낮에는 레크리에이션을 하고 저녁은 같이 해 먹었습니다.",
    photos: [
      { src: mt1, alt: "대성리 MT 에서 찍은 15기 단체 사진" },
      { src: mt2, alt: "MT 에서 레크리에이션을 하는 학회원들" },
      { src: mt3, alt: "MT 에서 함께 저녁을 먹는 학회원들" },
    ],
  },
  {
    id: "lean",
    month: "9월",
    title: "린스타트업 스프린트",
    when: "9.23 – 10.10",
    body: "2주 동안 팀별로 고객 문제를 가설로 세우고 직접 검증했습니다. 고객 반응을 보고 가설을 어떻게 고쳤는지 발표했습니다.",
    photos: [
      { src: lean1, alt: "린스타트업 스프린트 대상을 받은 팀" },
      { src: lean2, alt: "린스타트업 스프린트 결과를 발표하는 팀" },
      { src: lean3, alt: "린스타트업 스프린트 최우수상을 받은 팀" },
    ],
  },
  {
    id: "hackathon",
    month: "10월",
    title: "NEXT × VERY 연합 해커톤",
    short: "연합 해커톤",
    when: "10.31 – 11.1",
    where: "단군소프트 본사",
    body: "연세대 창업학회 VERY와 함께한 무박 2일 해커톤입니다. 트랙별로 주어진 타깃에서 문제를 정의하고 서비스를 만들었습니다. 저녁에는 멘토링이 있었고 래티스 강상원 대표님, Sume 임도현 대표님, AWS 김준형 님이 심사했습니다.",
    figure: {
      value: "12팀",
      label: "두 학교 학회원과 알럼나이 참가",
    },
    partners: [
      {
        label: "주최",
        logos: [logo("hosts", "VERY, USLASH, NEXT", 1618, 84)],
      },
      {
        label: "파트너",
        logos: [
          logo("hanbit", "한빛미디어", 349, 58),
          logo("jetbrains", "JetBrains", 337, 73),
          logo("tangunsoft", "단군소프트", 341, 95),
          logo("younglimwon", "영림원소프트랩", 383, 78),
          logo("lattice", "Lattice", 302, 79),
          logo("nvidia", "NVIDIA", 203, 150),
          logo("spacejump", "SpaceJump", 131, 150),
          logo("figma", "Figma", 341, 96),
          logo("kiro", "Kiro", 296, 83),
          logo("lablup", "Lablup", 401, 83),
          logo("sume", "Sume", 311, 91),
          logo("cafe24", "Cafe24", 352, 63),
          logo("aws", "AWS", 184, 110),
          logo("jpub", "제이펍", 194, 111),
          logo("dsng", "DS&G", 281, 67),
        ],
      },
    ],
    photos: [
      { src: hackathon1, alt: "NEXT × VERY 연합 해커톤 참가자 단체 사진" },
      { src: hackathon2, alt: "해커톤 현장에서 개발하는 참가자들" },
      { src: hackathon3, alt: "해커톤에서 멘토링을 받는 팀" },
    ],
  },
  {
    id: "corp",
    month: "11월",
    title: "기업과제",
    when: "11.11 – 11.18",
    body: "래티스와 테르밋이 낸 실제 과제를 일주일 동안 풀었습니다. 래티스는 고객 피드백 채팅 시스템, 테르밋은 바이럴 콘텐츠 제안과 AI 생성 미디어 일관성, 유망 상품 발굴이 과제였습니다. 발표 후 두 회사의 피드백을 받았습니다.",
    partners: [
      {
        label: "참여 기업",
        logos: [
          logo("lattice", "Lattice", 302, 79),
          logo("thermit", "Thermit", 281, 64),
        ],
      },
    ],
    photos: [
      { src: corp1, alt: "기업과제 발표를 마친 15기 단체 사진" },
      { src: corp2, alt: "기업과제 결과물을 발표하는 팀" },
      { src: corp3, alt: "기업과제 발표를 듣는 학회원들" },
    ],
  },
  {
    id: "night",
    month: "11월",
    title: "NEXT의 밤",
    when: "11.21",
    body: "데모데이 팀빌딩 전에 15기가 모인 자리입니다. 저녁을 먹고 한 명씩 개인 발표를 한 뒤 레크리에이션을 했습니다.",
    photos: [
      { src: night1, alt: "NEXT의 밤에서 개인 발표를 듣는 학회원들" },
      { src: night2, alt: "NEXT의 밤 저녁 식사" },
      { src: night3, alt: "NEXT의 밤 레크리에이션" },
    ],
  },
];

/**
 * 이번 기수의 데모데이.
 *
 * 일시와 장소는 확정된 값이다(데모데이 사이트 demoday/src/lib/event.ts 와 같다).
 * 한 번 나간 날짜는 바뀌어도 사람들이 기억하므로, 바뀌면 두 곳을 같이 고친다.
 *
 * 문구는 행사 전에도 후에도 그대로 읽히게 적는다("곧 열립니다" 같은 말을 쓰지
 * 않는다). 다음 기수의 데모데이가 정해질 때까지 이 자리가 지난 데모데이의
 * 기록으로 남는다.
 */
export const SEASON_DEMODAY = {
  label: "NEXT 15기 데모데이",
  title: "출항(Ship)",
  tagline: "세상에 없던 시작, 새로운 길을 향해",
  /**
   * 데모데이 공개 사이트. 이 앱의 화면이 아니라 따로 배포된 demoday/ 로 넘어간다
   * (next.config.js 의 rewrites). next/link 가 아니라 <a> 로 연다.
   */
  site: "/demoday",
  /** 홈 표지의 참관 신청 버튼(탑승권)에 적는 날짜. 아래 일시와 같은 날이다. */
  ticket: { date: "01.23", day: "SAT" },
  facts: [
    { label: "발표", value: "15기 6팀" },
    { label: "일시", value: "2027.01.23 (토) 12:30" },
    { label: "장소", value: "디캠프 선릉 6층 이벤트홀" },
  ],
  art: {
    src: shipArt,
    alt: "SHIP. 글자 I 자리에 발사되는 로켓이 서 있는 데모데이 컨셉 아트",
  },
};

export type SeasonSpeaker = {
  /** 카드뉴스의 '연사 강연 01' 번호 */
  no: string;
  org: string;
  /** 인스타그램에 이름을 올리지 않은 연사는 비워둔다. */
  name?: string;
  role: string;
  when: string;
  /** 무엇을 다뤘는지. 문장으로 풀지 않고 안내문처럼 적는다. */
  topic: string;
  /** 첫 장이 카드에 보이는 사진이다. 나머지는 눌렀을 때 뷰어에서 넘겨 본다. */
  photos: SeasonPhoto[];
  /** 회사 마크. 정사각형 아이콘. 없으면 이름만 나온다. */
  logo?: SeasonLogo;
};

export const SEASON_SPEAKERS: SeasonSpeaker[] = [
  {
    no: "01",
    org: "Sume",
    name: "임도현",
    role: "대표",
    when: "9.5",
    topic:
      "NEXT 12기 · 13기 운영진 출신. Sume 창업 계기와 Founders Inc 배치 합격 과정",
    photos: [
      { src: speaker1, alt: "강연하는 Sume 임도현 대표" },
      { src: speaker1b, alt: "강연이 끝나고 찍은 단체 사진" },
      { src: speaker1c, alt: "강연을 듣는 학회원들" },
    ],
    logo: logo("co-sume", "Sume", 160, 160),
  },
  {
    no: "02",
    org: "BZCF",
    role: "대표",
    when: "9.30",
    topic: "창업을 시작하게 된 계기와 사업하면서 겪은 일들",
    photos: [
      { src: speaker2, alt: "BZCF 대표의 강연을 듣는 학회원들" },
      { src: speaker2c, alt: "강연을 듣는 학회원들" },
    ],
    logo: logo("co-bzcf", "BZCF", 160, 160),
  },
  {
    no: "03",
    org: "Fountain",
    name: "류기백",
    role: "대표",
    when: "10.10",
    topic: "사전 질문 Q&A. 20대 창업 경험, 아이템·시장 선정 기준",
    photos: [
      { src: speaker3, alt: "질문에 답하는 Fountain 류기백 공동창업자" },
      { src: speaker3b, alt: "강연 현장" },
      { src: speaker3c, alt: "강연을 듣는 학회원들" },
    ],
    logo: logo("co-fountain", "Fountain", 150, 150),
  },
  {
    no: "04",
    org: "도르(DOR)",
    name: "조형래",
    role: "대표",
    when: "11.7",
    topic: "창업 실패 경험과 도르 성장 과정, 팀 빌딩과 자금 조달",
    photos: [
      { src: speaker4, alt: "강연하는 도르 조형래 대표" },
      { src: speaker4b, alt: "강연이 끝나고 찍은 단체 사진" },
      { src: speaker4c, alt: "강연 발표 자료" },
    ],
    logo: logo("co-dor", "도르", 160, 160),
  },
  {
    no: "05",
    org: "OptimizerAI",
    name: "김영근",
    role: "대표",
    when: "11.21",
    topic: "사전 질문 패널 토크. 아이템 선정, 고객 검증, AI 활용, 팀 빌딩",
    photos: [
      { src: speaker5, alt: "패널 토크를 하는 OptimizerAI 김영근 대표" },
      { src: speaker5b, alt: "강연이 끝나고 찍은 단체 사진" },
      { src: speaker5c, alt: "강연을 듣는 학회원들" },
    ],
    logo: logo("co-optimizerai", "OptimizerAI", 160, 160),
  },
  {
    no: "06",
    org: "Fastrepl(Char)",
    name: "정지헌",
    role: "대표",
    when: "11.28",
    topic:
      "Stop Going Global. 실리콘밸리의 창업 환경, 글로벌 진출의 현실, 나에게 맞는 선택",
    photos: [
      { src: speaker6, alt: "강연하는 Fastrepl(Char) 정지헌 대표" },
      { src: speaker6b, alt: "마이크를 들고 이야기하는 정지헌 대표" },
      { src: speaker6c, alt: "강연을 듣는 학회원들" },
    ],
    logo: logo("co-char", "Char", 160, 160),
  },
  {
    no: "07",
    org: "EO",
    name: "김중철",
    role: "한국사업총괄",
    when: "12.26",
    topic:
      "초기 스타트업의 시장 진입과 사업 검증. GTM 전략, 초기 고객 확보, B2B 영업 사례",
    photos: [
      { src: speaker7, alt: "강연하는 EO 김중철 한국사업총괄" },
      { src: speaker7b, alt: "시장 검증과 GTM을 다룬 강연을 듣는 학회원들" },
      { src: speaker7c, alt: "2023년 NEXT 강연 사진을 보여주는 김중철 한국사업총괄" },
    ],
    logo: logo("co-eo", "EO", 160, 160),
  },
];

export type PastSpeaker = {
  org: string;
  name: string;
  role?: string;
  photo?: StaticImageData;
};

/**
 * 지난 기수에 다녀간 연사.
 *
 * 출처는 기수별 인수인계 문서의 강연 목록이다. 섭외했지만 오지 못한 분은
 * 넣지 않는다. 소속과 직함은 강연 당시 기준이라 지금과 다를 수 있다.
 */
export const PAST_SPEAKERS: {
  generation: number;
  period: string;
  people: PastSpeaker[];
}[] = [
  {
    generation: 14,
    period: "2026 상반기",
    people: [
      { org: "바카티오", name: "지현준", role: "대표", photo: gen14Vacatio },
      { org: "모두닥", name: "안무혁", role: "대표", photo: gen14Modoodoc },
      { org: "스캐터랩", name: "김종윤", role: "대표", photo: gen14Scatterlab },
      {
        org: "마이리얼트립",
        name: "이동건",
        role: "대표",
        photo: gen14Myrealtrip,
      },
    ],
  },
  {
    generation: 13,
    period: "2025",
    people: [
      { org: "ZUZU", name: "서광열", role: "대표" },
      { org: "가방끈", name: "이지우", role: "대표" },
      { org: "그룹바이", name: "임진하", role: "대표" },
      { org: "BASS Ventures", name: "신윤호", role: "대표" },
      { org: "블루포인트", name: "박정수", role: "심사역" },
      { org: "블루포인트", name: "박은애", role: "심사역" },
      { org: "BASS Ventures", name: "이태양", role: "대표" },
      { org: "프라이머", name: "설은서", role: "파트너" },
      { org: "BASS Ventures", name: "안재구", role: "심사역" },
      { org: "리브라이블리", name: "지창대", role: "대표" },
      { org: "멋쟁이사자처럼", name: "나성영", role: "대표" },
      { org: "모두닥", name: "안무혁", role: "대표" },
      { org: "래티스", name: "강상원", role: "대표" },
    ],
  },
  {
    generation: 12,
    period: "2024",
    people: [
      { org: "제로초", name: "조현영", role: "CTO" },
      { org: "팀스파르타", name: "이범규", role: "대표" },
      { org: "퓨처플레이", name: "전아람", role: "수석심사역" },
      { org: "BASS Ventures", name: "신윤호", role: "대표" },
      { org: "마이리얼트립", name: "이동건", role: "대표" },
    ],
  },
  {
    generation: 11,
    period: "2023",
    people: [
      { org: "퓨처플레이", name: "권오형", role: "대표" },
      { org: "EO", name: "김중철", role: "PO" },
      { org: "내이루리", name: "정현강", role: "대표" },
    ],
  },
];

/** 달 순서를 유지한 채 같은 달끼리 묶는다. */
export function groupByMonth(entries: SeasonEntry[] = SEASON_LOG) {
  const groups: { month: string; entries: SeasonEntry[] }[] = [];
  entries.forEach((entry) => {
    const last = groups[groups.length - 1];
    if (last && last.month === entry.month) last.entries.push(entry);
    else groups.push({ month: entry.month, entries: [entry] });
  });
  return groups;
}

/**
 * "9.2 – 9.23" 을 "09.02 — 09.23" 으로. 화면에 보일 때만 자릿수를 맞춘다.
 * 숫자 폭을 고정해 두었으므로 자릿수가 같아야 날짜들이 세로로 가지런하다.
 */
export function formatWhen(when: string) {
  return when
    .split("–")
    .map((part) =>
      part
        .trim()
        .split(".")
        .map((n) => n.padStart(2, "0"))
        .join("."),
    )
    .join(" — ");
}

/** 직함 뒤에 '님' 을 붙인다. 연사는 화면 어디서나 이 표기로 부른다. */
export function honorific(role?: string) {
  return role ? `${role}님` : "님";
}

/** "Sume 임도현 대표님". 이름을 공개하지 않은 연사는 소속과 직함만 나온다. */
export function speakerName(speaker: {
  org: string;
  name?: string;
  role?: string;
}) {
  return [speaker.org, speaker.name, honorific(speaker.role)]
    .filter(Boolean)
    .join(" ");
}
