import React from "react";
import dynamic from "next/dynamic";
import SectionPage from "components/layout/SectionPage";
import { ABOUT } from "constants/sections";

/**
 * ABOUT US — 탭마다 주소가 있다(/about, /about/history ...).
 * 구조는 pages/activities 와 같다. 탭 구성은 constants/sections.ts.
 */
const VIEWS: Record<string, React.ComponentType> = {
  "": dynamic(() => import("components/about/greeting")),
  history: dynamic(() => import("components/about/history")),
  achievement: dynamic(() => import("components/about/achievement")),
  partners: dynamic(() => import("components/about/partners")),
  faq: dynamic(() => import("components/about/faq")),
};

export default function About({ slug }: { slug: string }) {
  const View = VIEWS[slug] ?? VIEWS[""];

  return (
    <SectionPage section={ABOUT} slug={slug}>
      <View />
    </SectionPage>
  );
}

export async function getStaticPaths() {
  return {
    paths: ABOUT.tabs.map((tab) => ({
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
