import React, { useEffect, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { track } from "lib/analytics";
import { SITE_URL } from "constants/seo";
import { SITE_TITLE, findTab, tabHref, type Section } from "constants/sections";
import * as S from "styles/layout/section";
import { SrOnly } from "styles/ui/srOnly";

/**
 * 탭으로 나뉜 페이지(ABOUT US, ACTIVITIES)의 공통 틀.
 *
 * 탭마다 주소가 따로 있고(constants/sections.ts), 이 틀이 그 주소에 맞는
 * 제목·설명·탭 줄을 붙인다. 내용(children)은 서버에서 그려져 HTML 에 들어간다.
 */
export default function SectionPage({
  section,
  slug,
  children,
}: {
  section: Section;
  slug: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const current = findTab(section, slug);
  const title = `${current.title} | ${SITE_TITLE}`;
  const listRef = useRef<HTMLUListElement | null>(null);

  /*
   * 예전 주소(?key=N)로 들어온 경우 새 주소로 바꿔 준다. 서버에서도 넘기지만
   * (next.config.js) 사이트 안에서 이동할 때는 여기서 한 번 더 받는다.
   */
  useEffect(() => {
    const key = router.query.key;
    if (typeof key !== "string") return;
    const target = section.tabs.find((tab) => tab.key === key);
    router.replace(target ? tabHref(section, target.slug) : section.base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.query.key]);

  // 스크롤 등장 효과(data-aos)를 쓰는 탭이 있다.
  useEffect(() => {
    import("aos").then((AOS) => AOS.default.init());
  }, []);

  // 어느 탭이 실제로 읽히는지 운영진 화면에서 보기 위한 기록.
  useEffect(() => {
    track("tab_view", { path: section.base, tab: current.label });
  }, [section.base, current.label]);

  // 좁은 화면에서 지금 탭이 탭 줄 밖에 있으면 보이는 곳으로 끌어온다.
  useEffect(() => {
    const list = listRef.current;
    const bar = list?.parentElement;
    const item = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!bar || !item || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollLeft = item.offsetLeft - (bar.clientWidth - item.offsetWidth) / 2;
  }, [slug]);

  /* 검색 결과에 '홈 > ACTIVITIES > 세션' 같은 경로로 표시될 수 있게 한다. */
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "NEXT", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: section.name,
        item: `${SITE_URL}${section.base}`,
      },
      ...(slug
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: current.title,
              item: `${SITE_URL}${tabHref(section, slug)}`,
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta
          key="description"
          name="description"
          content={current.description}
        />
        <meta key="og:title" property="og:title" content={title} />
        <meta
          key="og:description"
          property="og:description"
          content={current.description}
        />
        <meta key="twitter:title" name="twitter:title" content={title} />
        <meta
          key="twitter:description"
          name="twitter:description"
          content={current.description}
        />
        <script
          key="ld-breadcrumb"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
        />
      </Head>

      <S.Container>
        {/* 이 페이지의 주제. 보이는 제목은 각 탭이 따로 둔다(h2). */}
        <SrOnly as="h1">{current.title}</SrOnly>
        <S.TabBar aria-label={`${section.name} 하위 메뉴`}>
          <S.TabList ref={listRef}>
            {section.tabs.map((tab) => {
              const on = tab.slug === current.slug;

              return (
                <li key={tab.slug}>
                  <Link
                    href={tabHref(section, tab.slug)}
                    passHref
                    legacyBehavior
                    scroll={false}
                  >
                    <S.Tab $on={on} aria-current={on ? "page" : undefined}>
                      {tab.label}
                    </S.Tab>
                  </Link>
                </li>
              );
            })}
          </S.TabList>
        </S.TabBar>

        {children}
      </S.Container>
    </>
  );
}
