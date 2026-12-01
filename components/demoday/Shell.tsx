import { House } from "@phosphor-icons/react/dist/csr/House";
import { NotePencil } from "@phosphor-icons/react/dist/csr/NotePencil";
import { Stamp } from "@phosphor-icons/react/dist/csr/Stamp";
import { Tray } from "@phosphor-icons/react/dist/csr/Tray";
import { UsersThree } from "@phosphor-icons/react/dist/csr/UsersThree";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect } from "react";

import {
  DemodayProvider,
  useDemoday,
  useOverview,
  usePreviewState,
} from "lib/demoday/context";
import { PERSONAS, SCENES, preview, type Scene } from "lib/demoday/preview";
import { DemodayBase, FONT_STYLESHEETS } from "styles/demoday/base";
import * as S from "styles/demoday/shell";

import MeMenu, { useMyAvatar } from "components/members/MeMenu";
import { usePendingPath } from "lib/usePendingPath";

import { usePill } from "./NavPill";
import NextMark from "./NextMark";
import Select from "./ui/Select";

/**
 * 데모데이 작업 공간의 뼈대.
 *
 * 페이지를 옮겨도 이 뼈대는 그대로 남는다(_app 이 getLayout 으로 한 번만 세운다).
 * 내비게이션이 매번 새로 그려지면 유리의 굴절 지도를 다시 만드느라 깜빡이고,
 * 읽어 둔 자료도 함께 버려진다.
 */

const BASE = "/members/demoday";

const OG = {
  title: "NEXT 15기 데모데이",
  description: "2027년 1월 23일 (토) 디캠프 선릉. NEXT 학회원이 데모데이를 준비하는 작업 공간입니다.",
  image: "https://www.next-ku.com/assets/demoday/og.png",
};

const TABS = [
  { href: BASE, label: "개요", Icon: House, exact: true, staff: false },
  { href: `${BASE}/tracker`, label: "트래커", Icon: NotePencil, exact: false, staff: false },
  { href: `${BASE}/teams`, label: "팀", Icon: UsersThree, exact: false, staff: false },
  { href: `${BASE}/submit`, label: "제출물", Icon: Tray, exact: false, staff: false },
  { href: `${BASE}/review`, label: "평가", Icon: Stamp, exact: false, staff: true },
];

/**
 * 서체 스타일시트를 머리에 붙인다.
 *
 * next/head 에 stylesheet 를 넣으면 pages router 가 경고하고, _document 에 넣으면
 * 공개 사이트의 모든 화면이 이 서체들을 받게 된다. 작업 공간에 들어왔을 때만
 * 직접 붙인다. 한 번 붙인 것은 떼지 않는다 - 다시 들어올 때 또 받지 않게.
 */
function useFontLinks() {
  useEffect(() => {
    for (const href of FONT_STYLESHEETS) {
      if (document.querySelector(`link[href="${href}"]`)) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
    }
  }, []);
}

export default function DemodayLayout({ children }: { children: React.ReactNode }) {
  useFontLinks();
  return (
    <S.Root className="dd">
      <Head>
        <meta key="robots" name="robots" content="noindex" />
        {/*
          링크를 카카오톡 등에 붙였을 때 보이는 것. 공개 사이트의 기본값(_app)을
          같은 key 로 덮는다. 로그인 전에도 그려져야 하므로 시즌 자료를 읽지 않고
          고정된 글과 그림을 쓴다. 그림의 원본은 docs/demoday/og-source.html 이다.
        */}
        <meta key="og:title" property="og:title" content={OG.title} />
        <meta key="og:description" property="og:description" content={OG.description} />
        <meta key="og:image" property="og:image" content={OG.image} />
        <meta key="twitter:title" name="twitter:title" content={OG.title} />
        <meta key="twitter:description" name="twitter:description" content={OG.description} />
        <meta key="twitter:image" name="twitter:image" content={OG.image} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
      </Head>
      <DemodayBase />
      <DemodayProvider fallback={(gate) => <Gate state={gate.state} />}>
        <Nav />
        <Stage>{children}</Stage>
        <PreviewControls />
      </DemodayProvider>
    </S.Root>
  );
}

/**
 * 본문. 다른 화면으로 가는 동안에는 옅어지고, 새 화면은 옅은 데서 올라온다.
 * 화면(주소의 틀)이 바뀔 때만 새로 세운다. 회차 탭처럼 물음표 뒤만 바뀌는 이동은
 * 같은 화면이므로 다시 올라오지 않는다.
 */
function Stage({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const going = usePendingPath();
  const leaving = !!going && going !== router.asPath.split("?")[0];

  /*
     트래커를 여는 데 가장 큰 덩어리는 편집기다(함께 쓰기까지 400KB 남짓). 한가할 때
     미리 받아 두면 트래커를 눌렀을 때 기다릴 것이 자료뿐이다.
  */
  useEffect(() => {
    const idle = (window as unknown as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback;
    const run = () => void import("components/demoday/editor/Workspace").catch(() => undefined);
    const id = idle ? idle(run, { timeout: 4000 }) : window.setTimeout(run, 2500);
    return () => {
      if (!idle) window.clearTimeout(id);
    };
  }, []);

  return (
    <S.Main key={router.pathname} data-pending={leaving ? "" : undefined}>
      {children}
    </S.Main>
  );
}

function Nav() {
  const router = useRouter();
  const { data } = useOverview();
  const viewer = data?.viewer;

  // 평가 탭은 운영진과 그 회차 평가자에게만 보인다. 학회원에게는 자리가 없다.
  const canReview =
    !!viewer &&
    (viewer.isAdmin || !!data?.rounds.some((r) => r.evaluatorIds.includes(viewer.id)));
  const tabs = TABS.filter((t) => !t.staff || canReview);

  // 누른 순간부터 그 탭에 불이 들어온다. 다음 화면을 받는 동안에도 눌린 것이 보인다.
  const going = usePendingPath();
  const path = going ?? router.asPath.split("?")[0];
  const { mode } = useDemoday();
  const avatar = useMyAvatar();
  const me = viewer
    ? {
        name: viewer.name,
        label: data?.people[viewer.id]?.label ?? "",
        // 미리보기의 사람은 지어낸 사람이다. 내 구글 사진을 붙이지 않는다.
        avatarUrl: mode === "live" ? avatar : null,
      }
    : null;
  const isOn = (t: (typeof TABS)[number]) =>
    t.exact ? path === t.href : path.startsWith(t.href);
  // 미리보기로 보는 중이면 옮겨 다녀도 미리보기가 풀리지 않게 한다.
  const keep = router.query.preview !== undefined ? "?preview" : "";
  const active = tabs.find(isOn)?.href ?? null;
  const top = usePill(active);
  const bottom = usePill(active);

  return (
    <>
      <S.TopBar>
        {/*
          as 가 아니라 forwardedAs 다. styled(Glass) 에 as 를 주면 Glass 자체가
          nav 태그로 바뀌어 유리가 통째로 사라진다.
        */}
        <S.Capsule forwardedAs="nav" refract aria-label="데모데이">
          <Link href="/members" passHref legacyBehavior>
            <S.Brand aria-label="학회원 공간으로">
              {/* 로켓은 늘 주황이다. 로고의 색을 바탕에 맞춰 바꾸지 않는다. */}
              <NextMark height={15} />
            </S.Brand>
          </Link>
          <S.Tabs ref={top.host}>
            {top.pill}
            {tabs.map((t) => (
              <Link key={t.href} href={t.href + keep} passHref legacyBehavior>
                <S.Tab data-tab={t.href} $on={isOn(t)} aria-current={isOn(t) ? "page" : undefined}>
                  {t.label}
                </S.Tab>
              </Link>
            ))}
          </S.Tabs>
          {me && <MeMenu {...me} canEdit={mode === "live"} canSignOut={mode === "live"} wide />}
        </S.Capsule>
      </S.TopBar>

      <S.MobileTop>
        <Link href="/members" aria-label="학회원 공간으로">
          <NextMark height={15} />
        </Link>
        {me && <MeMenu {...me} canEdit={mode === "live"} canSignOut={mode === "live"} />}
      </S.MobileTop>

      <S.TabBarWrap>
        <S.TabBar forwardedAs="nav" aria-label="데모데이">
          <S.TabGrid ref={bottom.host}>
            {bottom.pill}
            {tabs.map(({ href, label, Icon, ...t }) => {
              const on = isOn({ href, label, Icon, ...t });
              return (
                <Link key={href} href={href + keep} passHref legacyBehavior>
                  <S.TabItem data-tab={href} $on={on} aria-current={on ? "page" : undefined}>
                    <Icon size={22} weight={on ? "fill" : "regular"} />
                    {label}
                  </S.TabItem>
                </Link>
              );
            })}
          </S.TabGrid>
        </S.TabBar>
      </S.TabBarWrap>
    </>
  );
}

function Gate({ state }: { state: "loading" | "signed-out" | "not-approved" }) {
  const router = useRouter();

  if (state === "loading") {
    // 150ms 안에 끝나는 일이 대부분이라 글자를 띄우지 않는다. 자리만 지킨다.
    return <S.Gate aria-busy="true" />;
  }

  if (state === "signed-out") {
    return (
      <S.Gate>
        <div>
          <h1>학회원 로그인이 필요합니다</h1>
          <p>데모데이 작업 공간은 NEXT 학회원과 운영진만 볼 수 있습니다.</p>
          <p style={{ marginTop: 28 }}>
            <Link
              href={`/login?next=${encodeURIComponent(router.asPath)}`}
              passHref
              legacyBehavior
            >
              <S.InkButton>로그인</S.InkButton>
            </Link>
          </p>
        </div>
      </S.Gate>
    );
  }

  return (
    <S.Gate>
      <div>
        <h1>승인 후에 볼 수 있습니다</h1>
        <p>운영진이 가입을 확인하면 이 화면이 열립니다.</p>
        <p style={{ marginTop: 28 }}>
          <Link href="/members" passHref legacyBehavior>
            <S.InkButton>내 가입 상태 보기</S.InkButton>
          </Link>
        </p>
      </div>
    </S.Gate>
  );
}

/** 개발 서버에서만 보이는 역할·시점 바꾸기. */
function PreviewControls() {
  const { mode } = useDemoday();
  usePreviewState();
  if (mode !== "preview") return null;

  return (
    <S.PreviewBar>
      <span>미리보기</span>
      <span style={{ display: "flex", gap: 6 }}>
        <Select
          onInk
          label="보는 사람"
          value={preview.persona}
          options={PERSONAS.map((p) => ({ value: p.id, label: p.label, hint: p.hint }))}
          onChange={(v) => preview.setPersona(v)}
        />
        <Select
          onInk
          label="시점"
          value={preview.scene}
          options={SCENES.map((x) => ({ value: x.key, label: x.label }))}
          onChange={(v) => preview.setScene(v as Scene)}
        />
      </span>
    </S.PreviewBar>
  );
}
