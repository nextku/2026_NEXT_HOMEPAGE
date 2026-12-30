/**
 * 행사의 사실. 화면은 전부 여기서 읽는다(DESIGN.md 8).
 * 출처는 Figma "NEXT 15기"의 표지와 행사 개요다. 거기 없는 사실은 적지 않는다.
 */
export const EVENT = {
  title: "NEXT 15기 데모데이",
  concept: "출항",
  tagline: "세상에 없던 시작,\n새로운 길을 향해",
  lead: "15기가 8주 동안 만든 제품을 처음 공개합니다.",
  /** 한국 시간. 남은 시간은 이 값으로 센다. */
  startsAt: "2027-01-23T12:30:00+09:00",
  endsAt: "2027-01-23T17:30:00+09:00",
  dateDisplay: "2027. 01. 23",
  dateLong: "2027년 1월 23일(토) 12:30 ~ 17:30",
  dayTime: "토요일 12:30",
  venue: "디캠프 선릉 6층 이벤트홀",
  presenting: "15기 6팀",
  format: "키노트 · 팀 피칭 · VC 심사 · 시상 · 네트워킹",
  audience: "학회원 · 알럼나이 · 창업가 · 예비 창업자 · VC",
  scale: "100 ~ 130명",
  host: "고려대학교 소프트웨어 창업학회 NEXT",
  contact: "nextku.contact@gmail.com",
  /**
   * 참관 신청. 이벤터스의 행사 페이지로 간다(대표가 정한 주소, 2026-12-28).
   * 비우면 신청 버튼 대신 "추후 안내드립니다" 를 보여준다(신청을 닫을 때 쓴다).
   */
  registrationUrl: "https://event-us.kr/m/143634/66967" as string,
  /** 신청 마감. 행사 전날 밤까지 받는다. 참가비는 이벤터스 신청 화면과 같다(무료). */
  registrationClosesAt: "2027-01-22T23:59:59+09:00",
  registrationNote: "참관은 무료이고 1월 22일(금)까지 신청을 받습니다.",
} as const;

/**
 * 유입 경로별 신청 주소. 이 사이트에 `?utm_source=kakao` 처럼 들어온 사람은 신청 버튼도
 * 이벤터스의 같은 채널 추적 링크로 나간다. 그래서 사이트 통계의 유입 경로와 이벤터스의
 * UTM 통계가 같은 채널로 이어진다. 표에 없는 경로와 직접 방문은 EVENT.registrationUrl
 * (홈페이지 배너)로 나간다. 이벤터스 UTM 설정(2026-12-28)과 짝이라 한쪽을 바꾸면 함께 고친다.
 */
export const SIGNUP_BY_SOURCE: Record<string, string> = {
  kakao: "https://event-us.kr/m/143634/66969",
  instagram: "https://event-us.kr/m/143634/66966",
  linkedin: "https://event-us.kr/m/143634/66968",
  coldmail: "https://event-us.kr/m/143634/66970",
};

/** 같은 채널을 다르게 적은 것. */
export const SOURCE_ALIAS: Record<string, string> = {
  kakaotalk: "kakao",
  insta: "instagram",
  ig: "instagram",
  mail: "coldmail",
  email: "coldmail",
};

/**
 * 학회의 연락처와 바깥 링크. 푸터가 읽는다.
 * NEXT 사이트(www.next-ku.com) 푸터와 같은 값이다. 한쪽이 바뀌면 함께 고친다.
 * 사람 이름과 전화는 대표 한 사람만 적는다(DESIGN.md 7).
 */
export const ORG = {
  home: "https://www.next-ku.com",
  representative: { name: "이성민", phone: "010-8693-1884" },
  /** 큰 영문으로 적는 채널. 새 창으로 나간다. */
  channels: [
    { label: "Instagram", name: "인스타그램", icon: "instagram", href: "https://www.instagram.com/next_koreauniv/" },
    { label: "LinkedIn", name: "링크드인", icon: "linkedin", href: "https://www.linkedin.com/company/nextxlikelion/" },
  ],
  /** NEXT 사이트의 화면. 같은 사이트로 보고 같은 창에서 연다. */
  pages: [
    { label: "학회 홈페이지", href: "https://www.next-ku.com" },
    { label: "지원 안내", href: "https://www.next-ku.com/join" },
    { label: "개인정보처리방침", href: "https://www.next-ku.com/privacy" },
    { label: "이용약관", href: "https://www.next-ku.com/terms" },
  ],
} as const;

/** 순서대로 일어나는 다섯 가지. 점 그림과 짝이다. */
export const PARTS = [
  { icon: "mic", title: "키노트", detail: "선배 창업가의 창업 이야기" },
  {
    icon: "rocket",
    title: "팀 피칭",
    detail: "여섯 팀이 7분 발표하고 7분 질문받습니다.",
  },
  {
    icon: "check",
    title: "VC 심사",
    detail: "심사위원단이 심사하고 총평합니다.",
  },
  {
    icon: "trophy",
    title: "시상",
    detail: "심사 결과를 발표하고 수상 팀을 시상합니다.",
  },
  {
    icon: "people",
    title: "네트워킹",
    detail: "SHIP 부스에서 팀과 참석자가 만납니다.",
  },
] as const;

/** 지난 데모데이. 사진은 NEXT 홈페이지(/activities)에 공개된 것이다. */
export const PAST = [
  {
    src: "/past/2026-audience.webp",
    alt: "발표를 듣는 참석자들",
    caption: "2026 데모데이",
  },
  {
    src: "/past/2024-pitch.webp",
    alt: "무대에서 발표하는 학회원",
    caption: "2024 데모데이",
  },
  {
    src: "/past/2024-group.webp",
    alt: "행사를 마치고 찍은 단체 사진",
    caption: "2024 데모데이",
  },
  {
    src: "/past/2026-award.webp",
    alt: "대상을 받은 팀",
    caption: "2026 데모데이",
  },
  {
    src: "/past/2024-award.webp",
    alt: "대상을 받은 팀",
    caption: "2024 데모데이",
  },
] as const;

/**
 * 키노트 연사. 사진은 Figma "NEXT 15기"에 대표가 넣어 둔 것이다.
 * 직함은 2026-12-28 에 공개 기사로 확인했다(이태양: 2024년 9월 베이스 각자 대표 선임).
 */
export const SPEAKERS = [
  {
    name: "이동건",
    role: "마이리얼트립 대표",
    note: "2012년 마이리얼트립을 창업했습니다.",
    photo: "/people/lee-donggeon.webp",
    focus: "64% 30%",
  },
  {
    name: "이태양",
    role: "베이스벤처스 대표",
    note: "토스 공동창업자입니다.",
    photo: "/people/lee-taeyang.webp",
    focus: "50% 30%",
  },
] as const;

export const KEYNOTE = { time: "13:10 ~ 13:50", topic: "창업 경험" } as const;

/**
 * 타임테이블. major 는 크게, 나머지는 작게 적는다. detail 이 없는 키노트는 연사를 싣는다.
 *
 * 바탕은 Figma "08 프로그램 (안)" 이다. 2026-12-28 대표 결정으로 거기서 달라진 것:
 * 키노트 연사가 두 분(20분씩)이라 키노트를 60분에서 40분으로 줄였다. 남은 20분은 본 행사가
 * 일찍 끝나지 않도록 팀 피칭 2부(45분 → 60분, 1부와 같게)와 그 앞 휴식(10분 → 15분)에 돌렸다.
 *
 * 2026-12-29 대표 결정: 심사위원 네 분의 점수를 여섯 팀분 모으기에 10분은 짧아 심사 집계를
 * 20분으로 늘렸다. 그만큼 심사 총평과 시상을 25분에서 15분으로 줄이고(총평, 시상, 폐회),
 * 네트워킹 시작은 16:55 그대로 둔다.
 */
export const SCHEDULE = [
  {
    time: "12:30",
    title: "접수",
    detail: "참관객 입장, SHIP 부스 관람",
    major: false,
    icon: null,
  },
  {
    time: "13:00",
    title: "오프닝",
    detail: "학회장 인사, 심사위원 소개",
    major: false,
    icon: null,
  },
  { time: "13:10", title: "키노트", detail: null, major: true, icon: "mic" },
  {
    time: "13:50",
    title: "휴식",
    detail: "SHIP 부스 관람",
    major: false,
    icon: null,
  },
  {
    time: "14:05",
    title: "팀 피칭 1부",
    detail: "3팀. 팀당 발표 7분, 질의응답 7분",
    major: true,
    icon: "rocket",
  },
  {
    time: "15:05",
    title: "휴식",
    detail: "SHIP 부스 관람",
    major: false,
    icon: null,
  },
  {
    time: "15:20",
    title: "팀 피칭 2부",
    detail: "3팀. 팀당 발표 7분, 질의응답 7분",
    major: true,
    icon: "rocket",
  },
  {
    time: "16:20",
    title: "심사 집계",
    detail: "SHIP 부스 관람",
    major: false,
    icon: null,
  },
  {
    time: "16:40",
    title: "심사 총평과 시상",
    detail: "심사위원 총평, 수상 팀 발표, 폐회",
    major: true,
    icon: "trophy",
  },
  {
    time: "16:55",
    title: "네트워킹",
    detail: "SHIP 부스, 참석자 교류. 17:30 종료",
    major: true,
    icon: "people",
  },
] as const;

export const SCHEDULE_END = "17:30";
export const SCHEDULE_NOTE = "시간과 순서는 현장 상황에 따라 변동될 수 있습니다.";

/**
 * 참가 팀. 2026-12-15 키노트 연사용 소개 자료 "09 참가 팀" 의 이름, 분야, 소개, 로고.
 * 베토벤 로고는 2026-12-28 에 팀이 보내 준 파일이다.
 * 팀 3 은 아이템을 바꿔 TaaS(서비스 이름 Selon)가 됐다(2026-12-28, 트래커의 팀 소개 기준. 예전 이름은 비커밍).
 * TaaS 로고는 2026-12-28 에 대표가 보내 준 파일이다.
 * 팀 4 는 이름을 Dedeia 에서 JETFarm(제트팜)으로 바꿨다(2026-12-29, 대표가 전한 이름, 분야, 소개, 로고).
 * JETFarm 로고는 받은 파일의 검은 바탕을 그대로 두고 칸 크기에 맞춰 줄이기만 했다.
 * 아이템(분야, 한 줄 설명)은 사이트에 싣지 않는다(2026-12-29 대표가 정함). 화면에서만 숨기면 페이지
 * 소스에 남으므로 여기에도 두지 않는다.
 * light: 로고가 바탕이 투명한 어두운 색이라 어두운 칸에서 보이지 않을 때 칸을 밝게 한다.
 * 로고 자체는 고치지 않는다.
 */
export const TEAMS = [
  {
    name: "BeAnswer",
    logo: "/teams/beanswer.webp",
    light: false,
  },
  {
    name: "베토벤",
    logo: "/teams/beethoven.webp",
    light: false,
  },
  {
    name: "TaaS",
    logo: "/teams/taas.webp",
    light: false,
  },
  {
    name: "JETFarm",
    logo: "/teams/jetfarm.webp",
    light: false,
  },
  {
    name: "Simple Type",
    logo: "/teams/simpletype.webp",
    light: false,
  },
  {
    name: "B&B",
    logo: "/teams/bnb.webp",
    light: false,
  },
] as const;

export const TEAMS_NOTE = "팀 이름은 데모데이까지 바뀔 수 있습니다.";

/**
 * 심사위원. 2026-12-28 대표가 알려 준 네 분이다(박형우 심사역은 같은 날 수락, 14기에도 심사).
 * 직함은 확인 전이라 소속만 적는다(DESIGN.md 7: 확인된 직함만).
 * 로고는 알럼나이 구역과 같은 흰 한 가지 색이다. box 는 글줄 높이를 68 로 볼 때의 폭과 높이다.
 * 매쉬업벤처스와 스트롱벤처스 로고는 파트너 구역의 파일에서 색만 흰색으로 바꾼 것이다.
 */
export const JUDGES = [
  { name: "김하경", org: "ZD벤처스", logo: "/alumni/zd.webp", box: [159, 68] },
  { name: "김재민", org: "매쉬업벤처스", logo: "/judges/mashup-ventures.svg", box: [224, 50] },
  { name: "최주원", org: "어보브테크", logo: "/alumni/abovetech.webp", box: [236, 38] },
  { name: "박형우", org: "스트롱벤처스", logo: "/judges/strong-ventures.webp", box: [250, 55] },
] as const;

/** 참석자. 소개 자료 "04 참석자". */
export const AUDIENCE = [
  {
    who: "15기 학회원과 운영진",
    detail: "프로덕트를 직접 만들고 발표하는 6팀",
  },
  {
    who: "알럼나이",
    detail: "250명 이상의 네트워크. 창업자와 현업 개발자, 기획자",
  },
  { who: "창업가", detail: "스타트업을 운영하는 현직 창업가" },
  { who: "예비 창업자", detail: "타 대학 창업학회와 창업에 관심 있는 대학생" },
  { who: "VC와 심사위원", detail: "심사위원단과 참관 투자자" },
] as const;

/**
 * 알럼나이 기업. 소개 자료 "06 알럼나이". 사람 이름은 싣지 않는다.
 * 로고는 칸 없이 흰 한 가지 색으로 선다. public/alumni 의 파일은 소개 자료의 로고를
 * 투명 바탕의 흰색으로 바꾼 것이다(조코딩만 그림이라 색만 뺀다: photo).
 * box 는 글줄 높이를 68 로 볼 때 로고가 차지하는 폭과 높이다.
 */
export const ALUMNI = [
  {
    name: "Sume",
    fact: "Founders Inc, 카카오벤처스 등 투자",
    logo: "/alumni/sume.webp",
    box: [236, 68],
    photo: false,
  },
  {
    name: "천명",
    fact: "시리즈A 50억 원 · 알토스벤처스 주도",
    logo: "/alumni/chunmyung.webp",
    box: [131, 68],
    photo: false,
  },
  {
    name: "탈잉",
    fact: "누적 투자 190억 원",
    logo: "/alumni/taling.webp",
    box: [87, 60],
    photo: false,
  },
  {
    name: "테르밋",
    fact: "시드 투자 · 매쉬업벤처스",
    logo: "/alumni/thermit.webp",
    box: [296, 68],
    photo: false,
  },
  {
    name: "어보브테크",
    fact: "월 매출 1.5억 원 · 크릿벤처스USA 등 투자",
    logo: "/alumni/abovetech.webp",
    box: [236, 38],
    photo: false,
  },
  {
    name: "메셔",
    fact: "ETHSanFrancisco 2022 공동 우승",
    logo: "/alumni/mesher.webp",
    box: [302, 48],
    photo: false,
  },
  {
    name: "AILO",
    fact: "시드 투자 · 포스텍홀딩스",
    logo: "/alumni/ailo.webp",
    box: [239, 68],
    photo: false,
  },
  {
    name: "ZD벤처스",
    fact: "1호 펀드 43.6억 원 · 28곳 투자",
    logo: "/alumni/zd.webp",
    box: [159, 68],
    photo: false,
  },
  {
    name: "조코딩",
    fact: "프라이머 투자 · 크리에이터 펀드 1호",
    logo: "/alumni/jocoding.webp",
    box: [68, 68],
    photo: true,
  },
  {
    name: "대봉유통",
    fact: "시드 투자 · 매쉬업벤처스, ZD벤처스",
    logo: "/alumni/daebong.webp",
    box: [300, 64],
    photo: false,
  },
  {
    name: "론프라",
    fact: "더벤처스 투자 · TIPS 선정",
    logo: "/alumni/loanfra.webp",
    box: [258, 56],
    photo: false,
  },
  {
    name: "스페이스점프",
    fact: "시드 투자 · 나눔엔젤스",
    logo: "/alumni/spacejump.webp",
    box: [307, 46],
    photo: false,
  },
] as const;

/**
 * 파트너. NEXT 홈페이지(constants/partners.ts)에 실린 곳에, 이번 데모데이를 함께하는 더핵을 더했다
 * (2026-12-29, 대표가 로고를 보내 줌). 더핵 로고는 받은 그림(320px)을 같은 좌표로 옮겨 그린 SVG 다.
 * 디캠프 로고는 디캠프가 준 공식 파일(dcamp_Logo_RGB_Orange.svg)을 그대로 쓴다.
 * 색, 비율, 모양을 바꾸지 않는다(디캠프 요청).
 * `caption` 은 로고와 함께 적어야 하는 말이다. 디캠프는 로고만 따로 싣지 못하고
 * "공간후원" 을 붙여야 한다(디캠프 대관 가이드라인 2026.04, 홍보물 제작 가이드).
 * `wide` 는 가로로 아주 긴 로고다. 칸 안에서 폭을 조금 더 준다.
 */
export type Partner = { label: string; src: string; caption?: string; wide?: boolean };

export const PARTNERS: readonly Partner[] = [
  { label: "베이스벤처스", src: "/partners/bass.png" },
  { label: "퓨처플레이", src: "/partners/futureplay.png" },
  { label: "매쉬업벤처스", src: "/partners/mashup_ventures.svg" },
  { label: "디캠프", src: "/partners/dcamp.svg", caption: "공간후원" },
  { label: "어보브테크", src: "/partners/abovetech.webp" },
  { label: "메셔", src: "/partners/mesher.png" },
  { label: "논스(nonce)", src: "/partners/nonce.png" },
  { label: "데스커", src: "/partners/desker.svg" },
  { label: "스트롱벤처스", src: "/partners/strongventures.png" },
  { label: "ZUZU", src: "/partners/zuzu.png" },
  { label: "래티스", src: "/partners/lattice.svg" },
  { label: "테르밋", src: "/partners/thermit.svg" },
  { label: "스페이스점프", src: "/partners/spacejump.png" },
  { label: "Sume", src: "/partners/sume.png" },
  { label: "더핵(The Hack)", src: "/partners/thehack.svg", wide: true },
  {
    label: "고려대 경영대학 스타트업 스테이션",
    src: "/partners/startupStation.png",
  },
  { label: "고려대학교 크림슨창업지원단", src: "/partners/crimson.png" },
  { label: "고려대학교 산학협력단", src: "/partners/koreaindustry.jpeg" },
  { label: "고려대 안암동 캠퍼스타운", src: "/partners/campusTown.png" },
];

/**
 * 오시는 길. 주소와 지도 링크는 네이버 지도의 dcamp 장소 공유에서 왔다(2026-12-29, 대표가 보내 줌).
 * 네이버 지도의 장소 표기는 2층이지만 행사는 6층 이벤트홀에서 열린다.
 * 건물 이름(새롬빌딩)은 적지 않는다. 디캠프가 홍보물에 건물 명칭을 쓰지 말고 "디캠프 선릉"으로
 * 적어 달라고 했다(대관 승인 메일 2026-12-01).
 * `sponsorLogo` 는 어두운 바탕용 공식 파일(dcamp_Logo_RGB_White.svg)이고 고치지 않는다.
 */
export const VENUE = {
  sponsorLabel: "공간후원",
  sponsorName: "디캠프",
  sponsorLogo: "/partners/dcamp-white.svg",
  address: "서울 강남구 선릉로 551, 디캠프 선릉 6층",
  mapUrl: "https://naver.me/xbKVs8wL",
} as const;

/**
 * 자주 묻는 질문. 처음 듣는 사람이 검색하거나 묻는 것에 바로 답한다(DESIGN.md 8-1).
 * 주차는 디캠프 대관 가이드라인(2026.04)의 선릉 기준이다. 참가자 주차는 되지 않는다.
 * 시각과 이름은 위의 SCHEDULE, SPEAKERS 와 같은 값이다. 바뀌면 함께 고친다.
 */
export const FAQ = [
  {
    q: "데모데이가 무엇인가요?",
    a: "창업팀이 만든 제품과 사업을 투자자와 관객 앞에서 발표하는 행사입니다. NEXT 데모데이에서는 15기 여섯 팀이 8주 동안 만든 제품을 7분씩 발표하고, 벤처캐피털과 창업가 심사위원 네 분이 심사합니다.",
  },
  {
    q: "학회원이 아니어도 참관할 수 있나요?",
    a: "네. 창업을 고민하는 대학생, 이미 창업한 분, 투자자 모두 참관할 수 있습니다. 다른 대학 학생도 신청할 수 있습니다.",
  },
  {
    q: "참가비가 있나요? 언제까지 신청하나요?",
    a: "참관은 무료입니다. 이벤터스에서 2027년 1월 22일(금)까지 신청을 받습니다.",
  },
  {
    q: "키노트 연사는 누구인가요?",
    a: "이동건 마이리얼트립 대표와 이태양 베이스벤처스 대표입니다. 이태양 대표는 토스 공동창업자입니다. 두 분이 13:10부터 13:50까지 창업 경험을 이야기합니다.",
  },
  {
    q: "창업팀, 투자자와 이야기할 시간이 있나요?",
    a: "네. 쉬는 시간마다 팀별 부스가 열리고, 시상이 끝난 뒤 16:55부터 17:30까지 네트워킹을 합니다.",
  },
  {
    q: "주차할 수 있나요?",
    a: "참관객 주차는 되지 않습니다. 대중교통을 이용해 주세요. 장소는 서울 강남구 선릉로 551, 디캠프 선릉 6층 이벤트홀입니다.",
  },
] as const;
