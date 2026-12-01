import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { PencilSimple } from "@phosphor-icons/react/dist/csr/PencilSimple";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useState } from "react";

import { Application, Rejected, Waiting } from "components/member/AuthStates";
import MyProfile from "components/member/MyProfile";
import MembersLayout, { announceChange } from "components/members/Shell";
import Swap from "components/members/Swap";
import { deadlineText, rememberBoard } from "components/members/postText";
import { useEnter } from "components/members/useEnter";
import {
  authorText,
  fetchBoards,
  fetchPosts,
  whenText,
  type Board,
  type PostListItem,
} from "lib/community";
import { needsApplication } from "lib/memberLabel";
import { signOut, useAuth } from "lib/supabase/useAuth";
import * as B from "styles/members/board";
import * as U from "styles/members/ui";

/**
 * 학회원 게시판.
 *
 * 승인 전에는 절차를 안내하고, 승인된 뒤에는 게시판이 열린다. 한 주소가 두
 * 얼굴을 갖는 이유는 사용자가 하는 일이 "학회원 공간에 들어간다" 하나이기
 * 때문이다. 주소를 나누면 승인 직후 어디로 가야 하는지 다시 알려줘야 한다.
 *
 * 내 정보도 이 주소에 있다(?view=me). 내비게이션의 이름 메뉴와 아래 탭 바가
 * 어느 화면에서든 그리로 보낼 수 있어야 해서 상태가 아니라 주소에 둔다.
 */
export default function Members() {
  const router = useRouter();
  const { session, profile, profileError, loading, isApproved, isAdmin, refresh } = useAuth();
  const [rewriting, setRewriting] = useState(false);
  const showProfile = router.query.view === "me";

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  // 프로필이 바뀌면 이 화면과 내비게이션이 함께 다시 읽는다.
  const reload = () => {
    refresh();
    announceChange();
  };

  const body = () => {
    if (loading || !session) return <Skeleton />;

    if (!profile) {
      return (
        <U.Narrow>
          <U.Title>다시 로그인해 주세요</U.Title>
          <U.Lead>
            로그인 정보가 더 이상 유효하지 않습니다. 계정을 다시 만들었거나 오래된
            로그인이 남아 있는 경우입니다.
          </U.Lead>
          {profileError && (
            <U.Notice $bad style={{ marginTop: 20 }}>
              {profileError}
            </U.Notice>
          )}
          <U.Actions style={{ marginTop: 28 }}>
            <U.Go type="button" onClick={() => signOut("/login")}>
              다시 로그인
            </U.Go>
          </U.Actions>
        </U.Narrow>
      );
    }

    if (needsApplication(profile) || rewriting) {
      return (
        <Application
          profile={profile}
          // 대기 중에 고치러 들어온 경우에는 그만두고 돌아갈 수 있어야 한다.
          onCancel={rewriting && !needsApplication(profile) ? () => setRewriting(false) : undefined}
          onDone={() => {
            setRewriting(false);
            reload();
          }}
        />
      );
    }
    if (profile.status === "pending") {
      return <Waiting profile={profile} onCheck={reload} onRewrite={() => setRewriting(true)} />;
    }
    if (profile.status === "rejected") {
      return <Rejected profile={profile} onRewrite={() => setRewriting(true)} />;
    }

    if (showProfile) {
      // 메일로 가입한 사람만 비밀번호가 있다. 구글로만 들어온 계정에는 바꿀 것이 없다.
      const providers = (session.user.app_metadata?.providers ?? []) as unknown;
      const hasPassword =
        !Array.isArray(providers) || providers.length === 0 || providers.includes("email");
      return <MyProfile profile={profile} hasPassword={hasPassword} onSaved={reload} />;
    }

    return <Community isApproved={isApproved} isAdmin={isAdmin} />;
  };

  return (
    <>
      <Head>
        <title>{showProfile ? "내 정보" : "학회원 게시판"} | 고려대학교 소프트웨어 창업학회 NEXT</title>
        <meta name="robots" content="noindex" />
      </Head>
      {body()}
    </>
  );
}

Members.getLayout = (page: React.ReactElement) => <MembersLayout>{page}</MembersLayout>;

/* ─── 게시판 ──────────────────────────────────────────────────────────── */

function Community({ isApproved, isAdmin }: { isApproved: boolean; isAdmin: boolean }) {
  const router = useRouter();
  const boardSlug = (router.query.board as string) || null;

  const [boards, setBoards] = useState<Board[]>([]);
  const [posts, setPosts] = useState<PostListItem[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isApproved) return;
    fetchBoards().then(setBoards);
  }, [isApproved]);

  /*
   * 판을 바꿔도 이전 목록을 지우지 않는다.
   *
   * 처음에는 목록을 비우고 새로 받아 채웠다. 그 사이 화면이 비어서 판을 누를
   * 때마다 깜빡였다. 그래서 있던 것을 두고 흐리게만 했더니, 이번에는 흐려졌다
   * 돌아오는 것이 또 깜빡임으로 보였다 - 목록을 받는 데 보통 100ms 남짓이라
   * 표시가 뜨자마자 사라진다.
   *
   * 기다림을 알릴 값어치가 있을 만큼 오래 걸릴 때만 알린다. 그보다 빠르면
   * 바뀐 목록이 그냥 나타나는 것이 가장 조용하다.
   */
  useEffect(() => {
    if (!isApproved) return;
    let alive = true;

    const slow = window.setTimeout(() => {
      if (alive) setBusy(true);
    }, 250);

    fetchPosts(boardSlug).then((rows) => {
      if (!alive) return;
      window.clearTimeout(slow);
      setPosts(rows);
      setBusy(false);
    });

    return () => {
      alive = false;
      window.clearTimeout(slow);
    };
  }, [isApproved, boardSlug]);

  // 글을 읽고 돌아올 때 고른 판이 풀리지 않게, 보던 주소를 적어 둔다.
  useEffect(() => {
    rememberBoard(boardSlug ? `/members?board=${boardSlug}` : "/members");
  }, [boardSlug]);

  const current = useMemo(
    () => boards.find((b) => b.slug === boardSlug) ?? null,
    [boards, boardSlug],
  );

  // 공지처럼 운영진만 쓰는 판에서는 글쓰기 버튼을 보여주지 않는다.
  const canWrite = !current || current.write_role === "member" || isAdmin;
  const writeHref = boardSlug ? `/members/write?board=${boardSlug}` : "/members/write";

  const go = (slug: string | null) =>
    router.push(slug ? `/members?board=${slug}` : "/members", undefined, {
      shallow: true,
    });

  const enter = useEnter(posts !== null && posts.length > 0);
  const picks = [{ slug: null as string | null, name: "전체" }, ...boards];

  return (
    <U.Frame>
      {/*
         머리에는 지금 보는 판의 이름과 글쓰기만 둔다. 예전에는 "판을 골라 좁혀 볼
         수 있습니다" 같은 화면 설명이 한 줄 있었는데, 휴대폰에서는 그 줄과 단추가
         목록을 반 화면 아래로 밀었다. 설명은 판에 적어 둔 것이 있을 때만 보인다.
      */}
      <U.Head>
        <U.Title>{current ? current.name : "게시판"}</U.Title>
        {/* 글쓰기는 지금 보고 있는 판에 하는 일이라 그 제목 옆에 둔다. 이 화면의 주된 행동은 이것 하나다. */}
        {canWrite && (
          <Link href={writeHref} passHref legacyBehavior>
            <U.Go as="a">
              <PencilSimple size={18} weight="bold" />
              글쓰기
            </U.Go>
          </Link>
        )}
        {current?.description && <U.Lead>{current.description}</U.Lead>}
      </U.Head>

      {/* 옆 단이 설 수 없는 폭에서 판을 고르는 줄. 넓은 화면에서는 숨는다. */}
      <U.Chips $rail role="tablist" aria-label="판">
        {picks.map((b) => (
          <U.Chip
            key={b.slug ?? "all"}
            type="button"
            role="tab"
            aria-selected={boardSlug === b.slug}
            $on={boardSlug === b.slug}
            onClick={() => go(b.slug)}
          >
            {b.name}
          </U.Chip>
        ))}
      </U.Chips>

      <U.Shelf>
        <U.Split>
          {/*
             넓은 화면의 판 목록. 본문보다 조용하다 - 글자뿐이고 지금 판만 눌린 면이다.
             목록을 훑는 눈은 가운데 단에 머물고, 판을 바꿀 때만 왼쪽으로 간다.
          */}
          <U.Rail aria-label="판">
            {picks.map((b) => (
              <U.RailItem
                key={b.slug ?? "all"}
                type="button"
                $on={boardSlug === b.slug}
                aria-current={boardSlug === b.slug ? "true" : undefined}
                onClick={() => go(b.slug)}
              >
                {b.name}
              </U.RailItem>
            ))}
          </U.Rail>

          <Swap ready={posts !== null} skeleton={<ListSkeleton />}>
            <B.Feed $busy={busy} aria-busy={busy} {...enter}>
              {posts && posts.length === 0 ? (
                <B.Blank>
                  <p>{current ? `${current.name}에 아직 글이 없습니다.` : "아직 글이 없습니다."}</p>
                  {canWrite && (
                    <Link href={writeHref} passHref legacyBehavior>
                      <U.Plain as="a">첫 글 쓰기</U.Plain>
                    </Link>
                  )}
                </B.Blank>
              ) : (
                (posts ?? []).map((p) => <PostRow key={p.id} post={p} showBoard={!boardSlug} />)
              )}
            </B.Feed>
          </Swap>
        </U.Split>
      </U.Shelf>
    </U.Frame>
  );
}

function PostRow({ post, showBoard }: { post: PostListItem; showBoard: boolean }) {
  const due = post.deadline ? deadlineText(post.deadline) : null;
  const over = [showBoard ? post.board_name : null, post.company].filter(Boolean);

  return (
    <Link href={`/members/${post.id}`} passHref legacyBehavior>
      <B.Item>
        <B.ItemText>
          {(post.pinned || over.length > 0 || due) && (
            <B.ItemOver>
              {post.pinned && <b>고정</b>}
              {over.map((t) => (
                <span key={t}>{t}</span>
              ))}
              {/* 아직 낼 수 있는 마감은 굵게, 지난 것은 옅게. */}
              {due && (due.over ? <span>{due.text}</span> : <b>{due.text}</b>)}
            </B.ItemOver>
          )}

          <h2>{post.title}</h2>
          {post.excerpt && <p>{post.excerpt}</p>}

          <B.Meta>
            <b>
              {authorText(
                post.author_name,
                post.author_generation,
                post.author_title,
                post.author_staff_generation,
              )}
            </b>
            <span>{whenText(post.created_at)}</span>
            {post.comment_count > 0 && <span>댓글 {post.comment_count}</span>}
            {post.like_count > 0 && <span>좋아요 {post.like_count}</span>}
          </B.Meta>
        </B.ItemText>

        {/*
           줄의 끝에는 사진이 있으면 사진, 없으면 올렸을 때 나타나는 화살표가 온다.
           둘을 다 두면 사진이 줄의 오른쪽 끝에서 화살표 폭만큼 안으로 들어와,
           사진이 있는 줄과 없는 줄의 끝선이 어긋난다.
        */}
        {post.cover_url ? (
          <B.Thumb>
            <img src={post.cover_url} alt="" loading="lazy" />
          </B.Thumb>
        ) : (
          <B.ItemGo data-go aria-hidden>
            <ArrowRight size={18} />
          </B.ItemGo>
        )}
      </B.Item>
    </Link>
  );
}

/* ─── 읽는 중 ─────────────────────────────────────────────────────────── */

/** 목록과 같은 조판의 자리 표시. 판 이름 줄, 제목 줄, 요약 줄, 이름 줄. */
function ListSkeleton() {
  return (
    <B.Feed>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ padding: "20px 0 21px", borderBottom: "1px solid var(--line)" }}>
          <U.Line $w="54px" $h={12} />
          <U.Line $w={`${58 - i * 6}%`} $h={18} style={{ marginTop: 10 }} />
          <U.Line $w={`${84 - i * 5}%`} $h={13} style={{ marginTop: 11 }} />
          <U.Line $w="150px" $h={12} style={{ marginTop: 13 }} />
        </div>
      ))}
    </B.Feed>
  );
}

function Skeleton() {
  return (
    <U.Frame aria-busy="true">
      <U.Head>
        <U.Line $w="170px" $h={44} />
      </U.Head>
      <U.Shelf>
        <U.Split>
          <U.Rail as="div" aria-hidden>
            {[52, 40, 40, 74, 62].map((w, i) => (
              <U.Line key={i} $w={`${w}px`} $h={14} style={{ margin: "12px 0" }} />
            ))}
          </U.Rail>
          <ListSkeleton />
        </U.Split>
      </U.Shelf>
    </U.Frame>
  );
}
