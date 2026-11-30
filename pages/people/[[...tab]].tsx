import React from "react";
import SectionPage from "components/layout/SectionPage";
import Cardnews from "components/people/Cardnews";
import Member from "components/people/Member";
import { PEOPLE } from "constants/sections";
import { PEOPLE_INFORMATION } from "constants/people";
import { PEOPLE_INFORMATION_TYPE } from "types/people/people-information";

/**
 * PEOPLE — 탭마다 주소가 있다(/people, /people/14 ...).
 * 구조는 pages/about, pages/activities 와 같다. 탭 구성은 constants/sections.ts.
 *
 * 전에는 antd Tabs 안에 여섯 탭을 넣고 브라우저에서만 그렸다. 화면 폭을 잰 뒤에야
 * 내용이 나와서 서버가 보낸 HTML 에는 명단도 인터뷰도 없었다. 탭을 주소로 나누고
 * 그 주소의 내용을 빌드할 때 HTML 로 만든다.
 *
 * 첫 탭(slug 없음)은 알럼나이 인터뷰, 나머지는 기수 숫자가 slug 다.
 */
export default function People({
  slug,
  members,
}: {
  slug: string;
  members: PEOPLE_INFORMATION_TYPE[];
}) {
  return (
    <SectionPage section={PEOPLE} slug={slug}>
      {slug ? <Member peopleInformation={members} /> : <Cardnews />}
    </SectionPage>
  );
}

export async function getStaticPaths() {
  return {
    paths: PEOPLE.tabs.map((tab) => ({
      params: { tab: tab.slug ? [tab.slug] : [] },
    })),
    fallback: false,
  };
}

/*
 * 그 기수의 명단만 골라 넘긴다. 명단 전체(constants/people.ts)는 여기서만 읽으므로
 * 브라우저로 가는 스크립트에는 실리지 않고, 화면에 필요한 한 기수 분량만 간다.
 */
export async function getStaticProps({
  params,
}: {
  params?: { tab?: string[] };
}) {
  const slug = params?.tab?.[0] ?? "";
  const members = PEOPLE_INFORMATION.filter(
    (member) => String(member.gen) === slug,
  );

  return {
    // 값이 undefined 인 칸이 있으면 Next 가 직렬화하지 못한다. JSON 을 거쳐 걷어낸다.
    props: { slug, members: JSON.parse(JSON.stringify(members)) },
  };
}
