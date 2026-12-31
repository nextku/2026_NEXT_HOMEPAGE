/**
 * 검색엔진과 AI 검색이 읽는 정보.
 *
 * 화면에 보이는 문구와 따로 놀면 안 되므로 학회에 대한 사실(이름, 시작 연도,
 * 공식 채널)은 여기 한곳에 둔다. 연혁이나 채널이 바뀌면 여기를 먼저 고친다.
 */

/** 대표 주소. www 가 붙은 쪽이 기준이고 끝에 슬래시는 붙이지 않는다. */
export const SITE_URL = "https://www.next-ku.com";

export const SITE_NAME = "NEXT";

/** 경로를 받아 그 페이지의 대표 주소(canonical)를 만든다. 쿼리와 해시는 뗀다. */
export function canonicalOf(path: string) {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, "");
  // 옛 주소 /home 은 홈과 같은 화면이다. 대표 주소는 루트 하나로 모은다.
  if (!clean || clean === "/home") return `${SITE_URL}/`;
  return `${SITE_URL}${clean}`;
}

/**
 * 학회 자체에 대한 구조화 데이터(schema.org Organization).
 *
 * 화면에는 나오지 않고 검색엔진이 '이 사이트가 어떤 단체의 것인가' 를 판단할 때
 * 읽는다. 여기 없는 사실은 검색엔진이 다른 곳에서 추측한다 — 시작 연도가
 * 틀리게 알려진 것도 그래서다. 연혁(constants/about.ts)과 같은 값을 적는다.
 */
export const ORGANIZATION_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "NEXT",
  alternateName: [
    "고려대학교 소프트웨어 창업학회 NEXT",
    "고려대 소프트웨어 창업학회 NEXT",
    "넥스트",
    // 2018년 전의 이름. 지금도 이 이름으로 찾는 사람이 있다.
    "멋쟁이사자처럼 고려대학교",
  ],
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/assets/blackLogo.png`,
  description:
    "고려대학교 학생들이 운영하는 대학생 소프트웨어 창업학회(창업 동아리). 고려대 학부생·대학원생·졸업생이 전공과 개발 경험에 상관없이 모여 소프트웨어·IT 창업을 직접 해 봅니다. Sume, 지디벤처스(ZDVC), 조코딩, 천명, 바카티오, 스페이스점프, 테르밋, 어보브테크가 NEXT 알럼나이가 창업했거나 초기부터 함께한 회사입니다.",
  /*
   * 시작 연도는 2014년이다(대표 확인, 2026-12-30). 2013년은 서울대에서만 열린
   * 멋쟁이사자처럼 1기이고, 고려대는 2014년 2기부터다. 2018년은 이름을 NEXT 로
   * 바꾼 해다. 연혁 표(constants/about.ts)와 같다. 바깥에 적힌 연도와 다르면 검색엔진이 값을 섞어 쓰므로
   * 사이트 안팎에서 같은 연도를 쓴다.
   */
  foundingDate: "2014",
  email: "nextku.contact@gmail.com",
  // 제휴·후원 문의가 가는 곳. 화면의 문의 자리(/about/partners#contact)와 같다.
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "제휴·후원 문의",
    email: "nextku.contact@gmail.com",
    url: `${SITE_URL}/about/partners`,
    availableLanguage: ["ko", "en"],
  },
  parentOrganization: {
    "@type": "CollegeOrUniversity",
    name: "고려대학교",
    alternateName: "Korea University",
    sameAs: "https://www.korea.ac.kr",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "서울특별시 성북구",
    addressCountry: "KR",
  },
  sameAs: [
    "https://www.instagram.com/next_koreauniv/",
    "https://www.linkedin.com/company/nextxlikelion/",
  ],
};

/** 사이트 이름. 검색 결과에서 주소 위에 뜨는 이름을 정할 때 쓰인다. */
export const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: ["고려대학교 소프트웨어 창업학회 NEXT", "NEXT 고려대"],
  url: `${SITE_URL}/`,
  inLanguage: "ko",
  publisher: { "@id": `${SITE_URL}/#organization` },
};
