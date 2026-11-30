import React from "react";
import dynamic from "next/dynamic";
import SectionPage from "components/layout/SectionPage";
import { ACTIVITIES } from "constants/sections";

/**
 * ACTIVITIES — 탭마다 주소가 있다(/activities, /activities/session ...).
 *
 * 탭 구성과 제목·설명은 constants/sections.ts 에 있다. 여기서는 주소의 마지막
 * 조각(slug)을 그 탭의 화면에 잇기만 한다.
 *
 * dynamic 으로 불러오는 것은 탭별로 코드를 나누기 위해서다. 전과 달리
 * ssr:false 를 주지 않으므로 내용은 서버에서 그려져 HTML 에 들어간다.
 */
const VIEWS: Record<string, React.ComponentType> = {
  "": dynamic(() => import("components/activities/curriculum")),
  "why-next": dynamic(() => import("components/activities/whynext")),
  session: dynamic(() => import("components/activities/session")),
  project: dynamic(() => import("components/activities/project")),
  demoday: dynamic(() => import("components/activities/demoday")),
  archive: dynamic(() => import("components/activities/archive")),
};

export default function Activities({ slug }: { slug: string }) {
  const View = VIEWS[slug] ?? VIEWS[""];

  return (
    <SectionPage section={ACTIVITIES} slug={slug}>
      <View />
    </SectionPage>
  );
}

/* 탭 수만큼 페이지를 빌드할 때 미리 만들어 둔다. 목록에 없는 주소는 404. */
export async function getStaticPaths() {
  return {
    paths: ACTIVITIES.tabs.map((tab) => ({
      params: { tab: tab.slug ? [tab.slug] : [] },
    })),
    fallback: false,
  };
}

export async function getStaticProps({
  params,
}: {
  params?: { tab?: string[] };
}) {
  return { props: { slug: params?.tab?.[0] ?? "" } };
}
