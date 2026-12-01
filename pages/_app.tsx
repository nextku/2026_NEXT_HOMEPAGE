import GlobalStyle from "styles/GlobalStyle";
import React, { useState, useEffect } from "react";
import type { AppProps } from "next/app";
import { Session } from "next-auth";
import { SessionProvider } from "next-auth/react";
import { RecoilRoot } from "recoil";
import { useRouter, Router } from "next/router";
import { ChakraProvider } from "@chakra-ui/react";
import Loading from "components/loading/index";
import * as gtag from "lib/gtag";
import { startPresence, track } from "lib/analytics";
import Head from "next/head";
import Header from "components/header";
import Script from "next/script";
import NProgress from "nprogress";
import { canonicalOf } from "constants/seo";
import "nprogress/nprogress.css";

const defaultTitle = "NEXT - 고려대 | 고려대학교 소프트웨어 창업학회";
const defaultDescription =
  "고려대 소프트웨어 창업학회 NEXT에서는 혁신적인 아이디어를 현실로 만들어갈 창업가 인재를 모집합니다.";
const defaultImage =
  "https://next-recruit.s3.ap-northeast-2.amazonaws.com/assets/mail-main.png";
const defaultUrl = "https://www.next-ku.com/";

/*
 * 학회원 공간(/members 아래 전부와 /admin)은 공개 사이트와 다른 뼈대를 쓴다.
 *
 * 두 가지를 건너뛴다. 사이트 머리(Header)는 학회원 공간이 자기 내비게이션을
 * 갖고 있어서 겹치고, 페이지를 옮길 때 화면 전체를 로딩으로 바꿔치우는 동작은
 * 글을 쓰는 화면에서 치명적이다 - 뼈대가 통째로 사라졌다 돌아오면서 읽어 둔
 * 자료와 연결이 함께 끊긴다.
 *
 * 게시판 · 내 정보 · 운영(components/members/Shell)과 데모데이 작업 공간
 * (components/demoday/Shell)이 각자 뼈대를 갖고, 페이지가 getLayout 으로 고른다.
 * 로그인 화면(/login)은 여기 들지 않는다. 들어오기 전의 화면이라 공개 사이트의
 * 머리를 그대로 쓴다.
 */
const isWorkspace = (pathname: string) =>
  pathname === "/members" || pathname.startsWith("/members/") || pathname === "/admin";

type WithLayout = AppProps["Component"] & {
  getLayout?: (page: React.ReactElement) => React.ReactNode;
};

export default function App({
  Component,
  pageProps,
}: AppProps<{ session: Session }>) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const start = () => {
      // NProgress.start();
      setLoading(true);
    };
    const end = () => {
      // NProgress.done();
      setLoading(false);
    };

    Router.events.on("routeChangeStart", start);
    Router.events.on("routeChangeComplete", end);
    Router.events.on("routeChangeError", end);

    return () => {
      Router.events.off("routeChangeStart", start);
      Router.events.off("routeChangeComplete", end);
      Router.events.off("routeChangeError", end);
    };
  }, []);
  // GA 설정 시작
  const router = useRouter();

  useEffect(() => {
    const handleRouteChange = (url: any) => {
      gtag.pageview(url);
    };
    router.events.on("routeChangeComplete", handleRouteChange);
    router.events.on("hashChangeComplete", handleRouteChange);
    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
      router.events.off("hashChangeComplete", handleRouteChange);
    };
  }, [router.events]);
  // GA 설정 끝

  /*
   * 운영진 화면에 바로 보여줄 방문 기록. GA4 와 별개로 쌓는다.
   * 첫 진입은 이벤트가 안 오므로 여기서 한 번 남기고, 이후 이동은 라우터가 알린다.
   * 로그인해야 보이는 화면은 세지 않는다 — 사이트 유입과 성격이 다르다.
   */
  useEffect(() => {
    const PRIVATE = ["/login", "/members", "/admin"];
    const log = (path: string) => {
      const clean = path.split("?")[0];
      if (PRIVATE.includes(clean)) return;
      track("page_view", { path: clean });
    };

    log(window.location.pathname);
    const onRoute = (url: string) => log(url);
    router.events.on("routeChangeComplete", onRoute);
    return () => router.events.off("routeChangeComplete", onRoute);
  }, [router.events]);

  /*
   * 지금 보고 있는 사람 세기.
   *
   * 방문 기록과 달리 로그인 화면도 포함한다. "지금 몇 명이 사이트에 있는가" 를
   * 묻는 것이라 어느 쪽을 보고 있든 한 명이다. 대신 학회원·운영진은 표시가
   * 붙어서 화면에서 따로 센다.
   */
  useEffect(() => startPresence(), []);

  // 서버에서 HTML 을 만들 때도 값이 있어야 하므로 effect 가 아니라 여기서 계산한다.
  const canonical = canonicalOf(router.asPath);

  const workspace = isWorkspace(router.pathname);
  // 페이지가 자기 뼈대를 알려준다. 같은 뼈대를 쓰는 화면끼리는 뼈대가 유지된다.
  const getLayout = (Component as WithLayout).getLayout ?? ((page) => page);

  return (
    <SessionProvider session={pageProps.session}>
      <RecoilRoot>
        <ChakraProvider>
          <GlobalStyle>
            <Head>
              {/*
                대표 주소. 지금 보고 있는 경로로 만든다(쿼리는 뗀다).
                key 가 있어서 페이지가 같은 key 로 덮어쓸 수 있다.
              */}
              <link key="canonical" rel="canonical" href={canonical} />
              {/* Open Graph (Facebook, LinkedIn, etc.) */}
              <meta property="og:type" content="website" />
              <meta property="og:site_name" content="NEXT" />
              <meta property="og:locale" content="ko_KR" />
              <meta key="og:url" property="og:url" content={canonical} />
              <meta
                key="og:title"
                property="og:title"
                content="고려대 소프트웨어 창업 학회 | NEXT"
              />
              <meta
                key="og:description"
                property="og:description"
                content="고려대학교 소프트웨어 창업학회 NEXT(구 멋쟁이사자처럼 고려대). 개발과 창업을 함께 배우는 고려대 창업 동아리로, 학부생·대학원생·졸업생 누구나 전공과 코딩 경험에 상관없이 지원할 수 있습니다."
              />
              {/* key 를 준다. 화면이 자기 그림으로 덮을 수 있어야 한다(데모데이 작업 공간). */}
              <meta
                key="og:image"
                property="og:image"
                content="https://next-recruit.s3.ap-northeast-2.amazonaws.com/assets/mail-main.png"
              />
              <meta property="og:image:width" content="1200" />
              <meta property="og:image:height" content="630" />
              {/* Twitter Meta Tags */}
              <meta name="twitter:card" content="summary_large_image" />
              <meta
                key="twitter:title"
                name="twitter:title"
                content="고려대 소프트웨어 창업 학회 | NEXT"
              />
              <meta
                key="twitter:description"
                name="twitter:description"
                content="고려대학교 소프트웨어 창업학회 NEXT(구 멋쟁이사자처럼 고려대). 개발과 창업을 함께 배우는 고려대 창업 동아리로, 학부생·대학원생·졸업생 누구나 전공과 코딩 경험에 상관없이 지원할 수 있습니다."
              />
              <meta
                key="twitter:image"
                name="twitter:image"
                content="https://next-recruit.s3.ap-northeast-2.amazonaws.com/assets/mail-main.png"
              />
              {/* SEO Meta Tags */}
              <meta
                name="keywords"
                content="NEXT, 고려대학교, 창업, 학회, 소프트웨어"
              />
              {/*
                key 를 붙여야 개별 페이지에서 덮어쓸 수 있다. next/head 는 이름이
                아니라 key 로 중복을 제거하기 때문에, key 가 없으면 페이지에서 하나
                더 쓰는 순간 description 태그가 둘로 나간다.
              */}
              <meta
                key="description"
                name="description"
                content="고려대학교 소프트웨어 창업학회 NEXT(구 멋쟁이사자처럼 고려대). 개발과 창업을 함께 배우는 고려대 창업 동아리로, 학부생·대학원생·졸업생 누구나 전공과 코딩 경험에 상관없이 지원할 수 있습니다."
              />
            </Head>
            {!workspace && <Header></Header>}
            {/* GA 설정 시작 */}
            <Script
              strategy="afterInteractive"
              src="https://www.googletagmanager.com/gtag/js?id=G-EH9Q3YYL1L"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', 'G-EH9Q3YYL1L');
                `}
            </Script>
            <Script
              src="https://cdnjs.cloudflare.com/ajax/libs/aos/2.3.4/aos.js"
              strategy="afterInteractive"
            />
            {/* GA 설정 끝 */}
            {workspace ? (
              getLayout(<Component {...pageProps} />)
            ) : loading ? (
              <Loading />
            ) : (
              <Component {...pageProps} />
            )}
            {/* <Loading /> */}
          </GlobalStyle>
        </ChakraProvider>
      </RecoilRoot>
    </SessionProvider>
  );
}
