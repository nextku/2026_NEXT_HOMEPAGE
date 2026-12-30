import { EVENT, FAQ, ORG, SPEAKERS, VENUE } from "@/lib/event";

const PAGE = `${ORG.home}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}`;

/**
 * 행사 데이터(schema.org Event). 화면에는 나오지 않고 검색엔진이 일시, 장소, 주최, 참가비를 읽는다.
 * 값은 전부 event.ts 에서 온다. 화면에 없는 사실은 넣지 않는다(DESIGN.md 8-1).
 */
const DATA = {
  "@context": "https://schema.org",
  "@type": "Event",
  "@id": `${PAGE}#event`,
  name: `${EVENT.title} ${EVENT.concept}(SHIP)`,
  alternateName: "NEXT 15th DEMODAY: 출항(SHIP)",
  description: FAQ[0].a,
  url: PAGE,
  image: [`${PAGE}/opengraph-image.jpg`],
  inLanguage: "ko",
  startDate: EVENT.startsAt,
  endDate: EVENT.endsAt,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  isAccessibleForFree: true,
  location: {
    "@type": "Place",
    name: EVENT.venue,
    address: {
      "@type": "PostalAddress",
      streetAddress: "선릉로 551",
      addressLocality: "강남구",
      addressRegion: "서울특별시",
      addressCountry: "KR",
    },
    hasMap: VENUE.mapUrl,
  },
  organizer: {
    "@type": "Organization",
    // NEXT 사이트의 학회 데이터(constants/seo.ts)와 같은 단체임을 잇는다.
    "@id": `${ORG.home}/#organization`,
    name: EVENT.host,
    url: `${ORG.home}/`,
  },
  performer: SPEAKERS.map(({ name, role }) => ({ "@type": "Person", name, jobTitle: role })),
  // 신청을 닫으면(주소를 비우면) 신청 정보도 함께 빠진다.
  ...(EVENT.registrationUrl && {
    offers: {
      "@type": "Offer",
      name: "참관 신청",
      price: 0,
      priceCurrency: "KRW",
      availability: "https://schema.org/InStock",
      url: EVENT.registrationUrl,
      validFrom: "2026-12-28T00:00:00+09:00",
      validThrough: EVENT.registrationClosesAt,
    },
  }),
};

export function EventData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(DATA).replace(/</g, "\\u003c") }}
    />
  );
}
