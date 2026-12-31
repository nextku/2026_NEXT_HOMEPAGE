/**
 * 탭으로 나뉜 페이지(ABOUT US, ACTIVITIES)의 구성.
 *
 * 전에는 탭이 `/activities?key=2` 처럼 쿼리로만 구분됐다. 검색엔진은 쿼리가 다른
 * 주소를 같은 페이지로 보기 쉬워서 커리큘럼·세션·데모데이가 따로 검색되지
 * 않았다. 탭마다 주소를 준다(`/activities/session`). 주소가 따로 있어야 제목과
 * 설명도 따로 붙고, 검색 결과에 하위 링크로 뜰 후보가 된다.
 *
 * key 는 옛 쿼리 값이다. 이미 퍼진 `?key=N` 링크를 새 주소로 넘길 때만 쓴다.
 * slug 가 빈 문자열인 탭이 그 섹션의 첫 화면이다(`/activities`).
 */
export type SectionTab = {
  key: string;
  slug: string;
  label: string;
  /** 브라우저 탭과 검색 결과에 뜨는 제목의 앞부분 */
  title: string;
  /** 검색 결과의 설명문. 그 탭에 실제로 있는 내용만 적는다. */
  description: string;
};

export type Section = {
  base: string;
  /** 헤더 메뉴에 쓰는 이름. 방문 기록의 구분값이기도 하다. */
  name: string;
  tabs: SectionTab[];
};

export const SITE_TITLE = "고려대 소프트웨어 창업학회 NEXT";

export const ABOUT: Section = {
  base: "/about",
  name: "ABOUT US",
  tabs: [
    {
      key: "1",
      slug: "",
      label: "Greeting",
      title: "학회 소개와 인사말",
      description:
        "고려대학교 소프트웨어 창업학회 NEXT(구 멋쟁이사자처럼 고려대) 소개와 대표 인사말. 고려대 학부생·대학원생·졸업생이 전공과 코딩 경험에 상관없이 모여 IT 창업을 직접 해 보는 창업 동아리입니다.",
    },
    {
      key: "2",
      slug: "history",
      label: "History",
      title: "연혁",
      description:
        "2014년 멋쟁이사자처럼 고려대에서 시작해 2018년 NEXT로 이름을 바꾸고 지금까지, 연도별 연혁과 알럼나이 성과.",
    },
    {
      key: "3",
      slug: "achievement",
      label: "Achievement",
      title: "알럼나이 창업 성과",
      description:
        "고려대 창업학회 NEXT 알럼나이가 창업한 스타트업. Sume, 지디벤처스(ZDVC), 조코딩, 천명, 바카티오, 스페이스점프, 테르밋, 어보브테크, 론프라, 아일로, 메셔, 대봉유통 등의 투자 유치 내용과 코로나 알리미, 고려대 수강신청 알리미.",
    },
    {
      key: "4",
      slug: "partners",
      label: "Partners",
      title: "파트너와 제휴·후원 문의",
      description:
        "고려대 창업학회 NEXT와 함께하는 벤처캐피털, 스타트업, 기관 파트너. 기업과제, 연사 강연, 해커톤, 데모데이 심사로 함께할 수 있습니다. 제휴·후원 문의는 nextku.contact@gmail.com.",
    },
    {
      // 탭이 쿼리였던 때에는 없던 탭이라 넘겨줄 옛 주소가 없다.
      key: "5",
      slug: "faq",
      label: "FAQ",
      title: "자주 묻는 질문",
      description:
        "고려대 창업학회 NEXT에 자주 묻는 질문. 데모데이 참관, 지원 자격(학부생·대학원생·졸업생·휴학생), 코딩 경험, 활동 요일과 기간, 모집 시기와 선발 절차, 학회비.",
    },
  ],
};

export const ACTIVITIES: Section = {
  base: "/activities",
  name: "ACTIVITIES",
  tabs: [
    {
      key: "1",
      slug: "",
      label: "Curriculum",
      title: "커리큘럼",
      description:
        "고려대 창업학회 NEXT의 커리큘럼. 개발 세션은 HTML·React부터 백엔드, AI 기능 개발, 에이전틱 코딩까지, 창업 세션은 린스타트업·KPI·팀 빌딩까지 다루고 돈굴돈굴, 해커톤, 기업과제, 데모데이로 이어집니다.",
    },
    {
      key: "5",
      slug: "why-next",
      label: "Why NEXT",
      title: "왜 NEXT 인가",
      description:
        "고려대에서 창업을 시작하려는 사람에게 NEXT가 주는 것. 정해진 커리큘럼, 직접 만드는 개발 세션, 실전 프로젝트, 현업 연사, 알럼나이.",
    },
    {
      key: "2",
      slug: "session",
      label: "Session",
      title: "개발 세션과 창업 세션",
      description:
        "매주 수요일 개발 세션과 토요일 창업 세션. 코딩이 처음인 비전공자도 HTML·CSS·JavaScript·React·Next.js부터 배우고, 서비스 기획과 창업 실전으로 이어갑니다.",
    },
    {
      key: "3",
      slug: "project",
      label: "Project",
      title: "프로젝트",
      description:
        "배운 것을 팀으로 직접 만들어 보는 NEXT의 프로젝트. 린스타트업, 해커톤, 프로덕트데이.",
    },
    {
      key: "4",
      slug: "demoday",
      label: "Demoday",
      title: "데모데이",
      description:
        "한 기수의 마지막 무대, 고려대 창업학회 NEXT 데모데이. 창업팀이 만든 제품을 벤처캐피털 심사위원 앞에서 발표합니다. 15기 데모데이 출항(SHIP)은 2027년 1월 23일(토) 디캠프 선릉에서 열립니다.",
    },
    {
      key: "6",
      slug: "archive",
      label: "Archive",
      title: "15기 활동 기록과 연사 강연",
      description:
        "NEXT 15기가 2026년 2학기에 한 활동. 돈굴돈굴, 린스타트업 스프린트, 연세대 VERY와의 연합 해커톤, 기업과제, 연사 강연, 데모데이 준비.",
    },
  ],
};

/**
 * PEOPLE — 알럼나이 인터뷰와 기수별 학회원.
 *
 * 기수 탭의 slug 는 기수 숫자다(/people/14). 새 기수 명단을 constants/people.ts 에
 * 넣으면 여기에도 숫자를 하나 더한다. 명단 파일에서 기수를 뽑아 오지 않는 이유는
 * 이 파일이 헤더에도 실리기 때문이다. 명단을 끌어오면 모든 페이지가 그만큼 무거워진다.
 *
 * 탭이 쿼리였던 적이 없어 넘겨줄 옛 주소는 없다. key 는 순번만 맞춘다.
 */
const PEOPLE_GENERATIONS = [10, 11, 12, 13, 14];

export const PEOPLE: Section = {
  base: "/people",
  name: "PEOPLE",
  tabs: [
    {
      key: "1",
      slug: "",
      label: "Alumni",
      title: "알럼나이 인터뷰",
      description:
        "고려대 창업학회 NEXT 알럼나이 인터뷰. 2기부터 13기까지, 창업했거나 현업에서 일하는 알럼나이가 말하는 NEXT.",
    },
    ...PEOPLE_GENERATIONS.map((gen, i) => ({
      key: String(i + 2),
      slug: String(gen),
      label: `${gen}기`,
      title: `${gen}기 학회원`,
      // 한 기수의 부원이 다음 기수의 운영진이 된다(components/people/Member).
      description: `고려대학교 소프트웨어 창업학회 NEXT ${gen}기 학회원 명단. ${gen}기로 활동한 학회원과 ${gen + 1}기 운영진의 이름, 전공, 학번을 볼 수 있습니다.`,
    })),
  ],
};

/** 헤더의 좁은 화면 메뉴에서 하위 항목을 펼치는 섹션. */
export const SECTIONS = [ABOUT, ACTIVITIES];

export const tabHref = (section: Section, slug: string) =>
  slug ? `${section.base}/${slug}` : section.base;

export const findTab = (section: Section, slug: string) =>
  section.tabs.find((tab) => tab.slug === slug) ?? section.tabs[0];
