import { ChatsCircle } from "@phosphor-icons/react/dist/csr/ChatsCircle";
import { GearSix } from "@phosphor-icons/react/dist/csr/GearSix";
import { RocketLaunch } from "@phosphor-icons/react/dist/csr/RocketLaunch";
import { UserCircle } from "@phosphor-icons/react/dist/csr/UserCircle";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";

import NextMark from "components/demoday/NextMark";
import { fetchPendingCount } from "lib/community";
import { memberLabel } from "lib/memberLabel";
import { useAuth } from "lib/supabase/useAuth";
import { usePendingPath } from "lib/usePendingPath";
import { DemodayBase, FONT_STYLESHEETS } from "styles/demoday/base";
import * as D from "styles/demoday/shell";
import * as S from "styles/members/shell";

import { usePill } from "components/demoday/NavPill";

import MeMenu from "./MeMenu";

/**
 * 학회원 공간의 뼈대(게시판 · 내 정보 · 운영).
 *
 * 공개 사이트의 머리를 쓰지 않고 데모데이 작업 공간과 같은 내비게이션을 쓴다.
 * 로그인한 사람이 다니는 곳은 한 벌의 생김새여야 한다 - 게시판에서 데모데이로
 * 넘어갈 때 사이트가 바뀐 것처럼 보이면 안 된다.
 *
 * 페이지를 옮겨도 이 뼈대는 남는다(_app 이 getLayout 으로 한 번만 세운다).
 */

/**
 * 페이지가 프로필이나 승인 상태를 바꿨을 때 뼈대에 알리는 신호.
 *
 * 뼈대와 페이지가 각자 로그인 정보를 읽는다. 페이지에서 이름을 고쳐도 뼈대는
 * 모르므로, 고친 쪽이 이 신호를 보내면 뼈대가 다시 읽는다.
 */
export const MEMBERS_CHANGED = "members:changed";

export const announceChange = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MEMBERS_CHANGED));
};

/** 서체 스타일시트를 머리에 붙인다. 데모데이 뼈대와 같은 방식이다. */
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

export default function MembersLayout({ children }: { children: React.ReactNode }) {
  useFontLinks();
  return (
    <D.Root className="dd">
      <Head>
        <meta key="robots" name="robots" content="noindex" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
      </Head>
      <DemodayBase />
      <Nav />
      <Stage>{children}</Stage>
    </D.Root>
  );
}

/** 본문. 다른 화면으로 가는 동안 옅어지고, 새 화면은 옅은 데서 올라온다(데모데이 뼈대와 같다). */
function Stage({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const going = usePendingPath();
  const leaving = !!going && going !== router.asPath.split("?")[0];
  return (
    <D.Main key={router.pathname} data-pending={leaving ? "" : undefined}>
      {children}
    </D.Main>
  );
}

function Nav() {
  const router = useRouter();
  const { session, profile, loading, isApproved, isAdmin, refresh } = useAuth();
  const [pending, setPending] = useState(0);

  // refresh 는 그릴 때마다 새 함수다. 신호를 받는 쪽이 매번 다시 걸리지 않게 담아 둔다.
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => {
      refreshRef.current();
      setTick((n) => n + 1);
    };
    window.addEventListener(MEMBERS_CHANGED, on);
    return () => window.removeEventListener(MEMBERS_CHANGED, on);
  }, []);

  /*
     승인을 기다리는 사람 수. 운영 탭 옆에 둔다 - 들어가 봐야 알 수 있으면 며칠씩
     밀린다. 화면을 옮길 때와 승인·거절이 있었을 때 다시 센다.
  */
  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    void fetchPendingCount().then((n) => {
      if (alive) setPending(n);
    });
    return () => {
      alive = false;
    };
  }, [isAdmin, router.pathname, tick]);

  // 누른 순간부터 그 탭에 불이 들어온다. 다음 화면을 받는 동안에도 눌린 것이 보인다.
  const going = usePendingPath();
  const path = going ?? router.asPath.split("?")[0];
  const onMe = !going && path === "/members" && router.query.view === "me";

  const tabs = [
    {
      href: "/members",
      label: "게시판",
      Icon: ChatsCircle,
      on:
        (path === "/members" && !onMe) ||
        (path.startsWith("/members/") && !path.startsWith("/members/demoday")),
      show: true,
      count: 0,
    },
    {
      href: "/members/demoday",
      label: "데모데이",
      Icon: RocketLaunch,
      on: path.startsWith("/members/demoday"),
      // 승인 전에는 들어갈 수 없는 곳이다. 눌러서 막히는 탭은 보여주지 않는다.
      show: isApproved,
      count: 0,
    },
    { href: "/admin", label: "운영", Icon: GearSix, on: path === "/admin", show: isAdmin, count: pending },
  ].filter((t) => t.show);

  const mobileTabs = [
    ...tabs,
    ...(isApproved
      ? [{ href: "/members?view=me", label: "내 정보", Icon: UserCircle, on: onMe, count: 0 }]
      : []),
  ];
  const top = usePill(tabs.find((t) => t.on)?.href ?? null);
  const bottom = usePill(mobileTabs.find((t) => t.on)?.href ?? null);

  const name = profile?.name?.trim() || "내 계정";
  const label = profile ? memberLabel(profile) : "";
  /*
     이름 자리는 프로필까지 읽은 뒤에 그린다. 세션이 먼저 오고 프로필이 뒤따르는데,
     그 사이에 그리면 "내 계정" 이 잠깐 떴다가 이름으로 바뀐다.
  */
  const signedIn = !loading && !!session;
  // 구글로 들어온 사람의 사진. 로그인 정보에 들어 있다.
  const meta = (session?.user.user_metadata ?? {}) as Record<string, unknown>;
  const picture = meta.avatar_url ?? meta.picture;
  const avatar = typeof picture === "string" && /^https:\/\//.test(picture) ? picture : null;

  return (
    <>
      <D.TopBar>
        <S.CapsuleWrap>
          {/* as 가 아니라 forwardedAs 다. styled(Glass) 에 as 를 주면 유리가 사라진다. */}
          <D.Capsule forwardedAs="nav" refract aria-label="학회원 공간">
            <Link href="/members" passHref legacyBehavior>
              <D.Brand aria-label="게시판으로">
                {/* 로켓은 늘 주황이다. 로고의 색을 바탕에 맞춰 바꾸지 않는다. */}
              <NextMark height={15} />
              </D.Brand>
            </Link>
            <D.Tabs ref={top.host}>
              {top.pill}
              {tabs.map((t) => (
                <Link key={t.href} href={t.href} passHref legacyBehavior>
                  <D.Tab data-tab={t.href} $on={t.on} aria-current={t.on ? "page" : undefined}>
                    {t.label}
                    {t.count > 0 && <S.Count aria-label={`승인 대기 ${t.count}명`}>{t.count}</S.Count>}
                  </D.Tab>
                </Link>
              ))}
            </D.Tabs>
            {signedIn && (
              <MeMenu name={name} label={label} avatarUrl={avatar} canEdit={isApproved} wide />
            )}
          </D.Capsule>
        </S.CapsuleWrap>
      </D.TopBar>

      <D.MobileTop>
        <Link href="/members" aria-label="게시판으로">
          <NextMark height={15} />
        </Link>
        {signedIn && <MeMenu name={name} label={label} avatarUrl={avatar} canEdit={isApproved} />}
      </D.MobileTop>

      <D.TabBarWrap>
        <D.TabBar forwardedAs="nav" aria-label="학회원 공간">
          <D.TabGrid ref={bottom.host}>
            {bottom.pill}
            {mobileTabs.map(({ href, label: text, Icon, on, count }) => (
              <Link key={href} href={href} passHref legacyBehavior>
                <D.TabItem data-tab={href} $on={on} aria-current={on ? "page" : undefined}>
                  <Icon size={22} weight={on ? "fill" : "regular"} />
                  <span>
                    {text}
                    {count > 0 && <S.Count style={{ marginLeft: 4, fontSize: 12 }}>{count}</S.Count>}
                  </span>
                </D.TabItem>
              </Link>
            ))}
          </D.TabGrid>
        </D.TabBar>
      </D.TabBarWrap>
    </>
  );
}
