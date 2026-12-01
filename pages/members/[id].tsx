import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { Heart } from "@phosphor-icons/react/dist/csr/Heart";
import Head from "next/head";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";

import Face from "components/demoday/people/Face";
import GrowText from "components/demoday/ui/GrowText";
import Confirm from "components/members/Confirm";
import MembersLayout from "components/members/Shell";
import Swap from "components/members/Swap";
import { deadlineText, lastBoard } from "components/members/postText";
import {
  authorText,
  fetchComments,
  fetchMyLike,
  fetchPost,
  toggleLike,
  whenText,
  type Comment,
  type Post,
} from "lib/community";
import { createClient } from "lib/supabase/client";
import { useAuth } from "lib/supabase/useAuth";
import * as B from "styles/members/board";
import * as U from "styles/members/ui";

const PostBody = dynamic(() => import("components/editor/PostBody"), {
  ssr: false,
});

/**
 * 글 읽기.
 *
 * 본문을 넓게 두고 나머지는 뒤로 뺀다. 게시판에서 가장 오래 머무는 화면이라
 * 여기서 시선을 뺏는 것은 전부 방해다.
 */
export default function PostPage() {
  const router = useRouter();
  const { session, profile, loading, isApproved, isAdmin } = useAuth();
  const id = router.query.id as string | undefined;

  const [post, setPost] = useState<Post | null>(null);
  const [boardName, setBoardName] = useState("");
  const [author, setAuthor] = useState<{
    name: string | null;
    generation: number | null;
    title: string | null;
    staff_generation: number | null;
  } | null>(null);
  const [comments, setComments] = useState<Comment[] | null>(null);
  // 댓글을 못 읽은 것과 댓글이 없는 것은 화면이 구분해서 말해야 한다.
  const [commentError, setCommentError] = useState<string | null>(null);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [missing, setMissing] = useState(false);

  /*
     글 번호가 아닌 주소가 이 화면으로 들어온 경우(/members/demoday, /members/write).

     개발 서버는 "어떤 화면이 있는가" 의 목록을 브라우저가 1년 동안 저장하게
     내보낸다(Next 13.1 의 _devPagesManifest.json). 그 뒤에 생긴 화면은 옛 목록에
     없어서, 링크를 누르면 브라우저가 글 화면(/members/[id])으로 잘못 읽고 "글을 찾을
     수 없습니다" 를 띄웠다. 서버는 제대로 알고 있으므로, 글 번호가 아닌 것이 링크로
     들어오면 서버에서 다시 받아 온다.

     되풀이를 막는 기준은 "이 주소를 서버가 직접 이 화면으로 내려보냈는가" 다.
     서버가 내려보낸 것이면 정말 이 화면이 맞으므로(없는 글) 다시 받지 않는다.
     횟수로 막으면 안 된다 - 한 번만 고쳐 주고 두 번째부터는 다시 틀린 화면이 떴다.
  */
  const misrouted = !!id && !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id);
  useEffect(() => {
    if (!misrouted) return;
    const loaded = window.performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const servedHere =
      !!loaded &&
      new URL(loaded.name, window.location.href).pathname === window.location.pathname &&
      (window as unknown as { __NEXT_DATA__?: { page?: string } }).__NEXT_DATA__?.page ===
        "/members/[id]";
    if (servedHere) {
      // 서버도 이 화면이라고 한 주소다. 글 번호 모양이 아니므로 없는 글이다.
      setMissing(true);
      return;
    }
    window.location.replace(window.location.href);
  }, [misrouted]);


  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  useEffect(() => {
    // 글 번호가 아닌 주소는 읽으러 가지 않는다(위에서 서버에 다시 묻는다).
    if (!isApproved || !id || misrouted) return;
    let alive = true;

    (async () => {
      const p = await fetchPost(id);
      if (!alive) return;
      if (!p) {
        setMissing(true);
        return;
      }
      setPost(p);

      const supabase = createClient();
      const [{ data: b }, { data: pr }, { count }] = await Promise.all([
        supabase
          .from("boards")
          .select("name")
          .eq("id", p.board_id)
          .maybeSingle(),
        /*
           profiles 가 아니라 member_public 을 본다. profiles 의 정책은 본인과
           운영진에게만 열려 있어서, 일반 학회원이 남의 글을 열면 글쓴이 칸이
           비었다. 댓글에서 이미 겪은 것과 같은 문제다.
        */
        supabase
          .from("member_public")
          .select("name, generation, title, staff_generation")
          .eq("id", p.author_id)
          .maybeSingle(),
        supabase
          .from("post_likes")
          .select("post_id", { count: "exact", head: true })
          .eq("post_id", id),
      ]);

      if (!alive) return;
      setBoardName((b as { name: string } | null)?.name ?? "");
      setAuthor(pr as typeof author);
      setLikes(count ?? 0);

      if (session) setLiked(await fetchMyLike(id, session.user.id));
      const c = await fetchComments(id);
      setComments(c.rows);
      setCommentError(c.error);

      /*
       * 조회수.
       *
       * 한 사람이 한 번. 새로고침마다 올리면 글쓴이 본인이 제일 많이 올린다.
       *
       * 자기 글은 세지 않는다. 쓰고 나면 그 글로 넘어가고 고칠 때마다 다시
       * 들어가므로, 글쓴이가 열심일수록 조회수가 부푼다. 그 수는 남이 얼마나
       * 봤는지를 말해야 뜻이 있다.
       *
       * 올린 뒤에 표시한다. 예전에는 표시를 먼저 하고 요청을 보냈는데, 그러면
       * 요청이 실패해도 그 세션 동안 다시 시도하지 않는다. 실패는 조용히
       * 넘어가되 - 조회수 때문에 글이 안 열리면 안 된다 - 로그에는 남긴다.
       */
      const seenKey = `nextku_seen_${id}`;
      try {
        const mine = session?.user.id === p.author_id;
        if (!mine && !sessionStorage.getItem(seenKey)) {
          const { error: bumpErr } = await supabase.rpc("bump_view", {
            p_post: id,
          });
          if (bumpErr) console.error("[bump_view]", bumpErr.message);
          else sessionStorage.setItem(seenKey, "1");
        }
      } catch {
        /* 저장소를 못 쓰면 세지 않는다 */
      }
    })();

    return () => {
      alive = false;
    };
  }, [isApproved, id, session]);

  const mine = !!post && !!session && post.author_id === session.user.id;

  const onLike = async () => {
    if (!session || !post) return;
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    await toggleLike(post.id, session.user.id, next);
  };

  const [askDelete, setAskDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    if (!post) return;
    setDeleting(true);
    await createClient().from("posts").delete().eq("id", post.id);
    router.replace("/members");
  };

  /*
     돌아갈 곳. 목록에서 판을 골라 들어왔다면 그 판으로 돌아간다. 늘 전체 목록으로
     보내면 채용 글을 차례로 읽는 사람이 글 하나를 볼 때마다 판을 다시 골라야 한다.
     브라우저에서만 아는 값이라 처음 그림에서는 전체 목록을 가리킨다.
  */
  const [back, setBack] = useState("/members");
  useEffect(() => setBack(lastBoard()), []);

  if (loading || !session) {
    return (
      <U.Page aria-busy="true">
        <B.TopRow />
        <PostSkeleton />
      </U.Page>
    );
  }

  const due = post?.deadline ? deadlineText(post.deadline) : null;
  const who = authorText(
    author?.name ?? null,
    author?.generation ?? null,
    author?.title,
    author?.staff_generation,
  );

  return (
    <>
      <Confirm
        open={askDelete}
        tone="danger"
        title="이 글을 지웁니다"
        detail="되돌릴 수 없습니다. 달린 댓글도 함께 사라집니다."
        confirmLabel="지우기"
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setAskDelete(false)}
      />
      <Head>
        <title>{post ? `${post.title} | NEXT` : "글 | NEXT"}</title>
        <meta name="robots" content="noindex" />
      </Head>

      <U.Page>
        <B.TopRow>
          <Link href={back} passHref legacyBehavior>
            <U.Quiet as="a">
              <ArrowLeft size={16} weight="bold" />
              게시판
            </U.Quiet>
          </Link>
          {post && (mine || isAdmin) ? (
            <U.Actions>
              {mine && (
                <U.Small type="button" onClick={() => router.push(`/members/write?id=${post.id}`)}>
                  고치기
                </U.Small>
              )}
              <U.Small type="button" $danger onClick={() => setAskDelete(true)}>
                지우기
              </U.Small>
            </U.Actions>
          ) : null}
        </B.TopRow>

        {missing ? (
          <B.Blank>
            <p>글을 찾을 수 없습니다. 지워졌을 수 있습니다.</p>
            <Link href={back} passHref legacyBehavior>
              <U.Plain as="a">게시판으로</U.Plain>
            </Link>
          </B.Blank>
        ) : (
          <Swap ready={!!post} skeleton={<PostSkeleton />}>
            {post && (
              <>
                <B.PostHead>
                  <p>
                    {boardName}
                    {post.pinned ? " · 고정" : ""}
                  </p>
                  <h1>{post.title}</h1>

                  {(post.company || due) && (
                    <B.PostFacts>
                      {post.company}
                      {/* 지난 마감은 옅게. 아직 낼 수 있는 것만 본문 글자의 무게로 선다. */}
                      {due && (due.over ? <span>{due.text}</span> : due.text)}
                      {due && post.deadline && <span>{post.deadline.replace(/-/g, ". ")}</span>}
                    </B.PostFacts>
                  )}

                  <B.Byline>
                    {/* 글쓴이를 못 읽었으면 얼굴 자리도 그리지 않는다. 이름만 글자로 남는다. */}
                    {author ? (
                      <Link href={`/members/people/${post.author_id}`} passHref legacyBehavior>
                        <B.Author aria-label={`${who} 프로필`}>
                          <Face id={post.author_id} name={author.name ?? "?"} size={28} />
                          <b>{who}</b>
                        </B.Author>
                      </Link>
                    ) : (
                      <span>{who}</span>
                    )}
                    <span>{whenText(post.created_at)}</span>
                    {post.view_count > 0 && <span>조회 {post.view_count}</span>}
                  </B.Byline>
                </B.PostHead>

                <B.PostBody>
                  <PostBody doc={post.content} />
                </B.PostBody>

                <U.Actions style={{ marginTop: 22 }}>
                  <B.Like type="button" $on={liked} aria-pressed={liked} onClick={onLike}>
                    <Heart size={18} weight={liked ? "fill" : "regular"} />
                    {likes > 0 ? `좋아요 ${likes}` : "좋아요"}
                  </B.Like>
                </U.Actions>

                <CommentSection
                  postId={post.id}
                  comments={comments}
                  loadError={commentError}
                  meId={session.user.id}
                  meName={profile?.name ?? ""}
                  isAdmin={isAdmin}
                  reload={async () => {
                    const c = await fetchComments(post.id);
                    setComments(c.rows);
                    setCommentError(c.error);
                  }}
                />
              </>
            )}
          </Swap>
        )}
      </U.Page>
    </>
  );
}

PostPage.getLayout = (page: React.ReactElement) => <MembersLayout>{page}</MembersLayout>;

/** 글과 같은 조판의 자리 표시. 판 이름, 제목, 글쓴이 줄, 본문 몇 줄. */
function PostSkeleton() {
  return (
    <div style={{ marginTop: 26 }}>
      <U.Line $w="72px" $h={14} />
      <U.Line $w="78%" $h={36} style={{ marginTop: 14 }} />
      <U.Line $w="210px" $h={16} style={{ marginTop: 22 }} />
      <div style={{ marginTop: 58 }}>
        {[94, 88, 97, 61].map((w, i) => (
          <U.Line key={i} $w={`${w}%`} $h={15} style={{ marginTop: 16 }} />
        ))}
      </div>
    </div>
  );
}

/* ─── 댓글 ────────────────────────────────────────────────────────────── */

function CommentSection({
  postId,
  comments,
  loadError,
  meId,
  isAdmin,
  reload,
}: {
  postId: string;
  comments: Comment[] | null;
  /** 목록을 못 읽은 이유. 없으면 정상이다. */
  loadError: string | null;
  meId: string;
  meName: string;
  isAdmin: boolean;
  reload: () => Promise<void>;
}) {
  const [body, setBody] = useState("");
  /*
     답글은 그 댓글 바로 아래에 칸이 열린다. 예전에는 "답글" 을 누르면 맨 아래의
     댓글 칸이 답글 칸으로 바뀌었는데, 댓글이 많으면 그 칸이 화면 밖에 있어서
     눌러도 아무 일도 없는 것처럼 보였다. 글도 따로 담는다 - 댓글을 쓰다가 답글을
     눌러도 쓰던 댓글이 답글로 넘어가지 않는다.
  */
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (e: React.FormEvent, parent: string | null) => {
    e.preventDefault();
    const text = (parent ? reply : body).trim();
    if (busy || !text) return;
    setBusy(true);
    setError("");

    /*
     * 결과를 확인한다.
     *
     * 예전에는 insert 를 보내고 곧바로 입력창을 비웠다. 실패해도 화면에는
     * 아무 말이 없고 쓴 글만 사라져서, 눌렀는데 아무 일도 안 일어나는 것처럼
     * 보였다. 실패하면 쓴 글을 남겨두고 이유를 보여준다.
     */
    const { error: err } = await createClient()
      .from("post_comments")
      .insert({
        post_id: postId,
        parent_id: parent,
        author_id: meId,
        body: text,
      });

    if (err) {
      setError(`댓글을 올리지 못했습니다. ${err.message}`);
      setBusy(false);
      return;
    }

    if (parent) {
      setReply("");
      setReplyTo(null);
    } else {
      setBody("");
    }
    await reload();
    setBusy(false);
  };

  /*
   * 지운 댓글은 자리를 남긴다. 통째로 없애면 그 아래 답글이 무엇에 대한
   * 답인지 알 수 없게 된다.
   */
  const [askRemove, setAskRemove] = useState<string | null>(null);

  const remove = async (id: string) => {
    setAskRemove(null);
    setError("");
    const { error: err } = await createClient()
      .from("post_comments")
      .update({ deleted_at: new Date().toISOString(), body: "" })
      .eq("id", id);
    if (err) {
      setError(`댓글을 지우지 못했습니다. ${err.message}`);
      return;
    }
    await reload();
  };

  const all = comments ?? [];
  const repliesOf = (id: string) =>
    all.filter((c) => c.parent_id === id && !c.deleted_at);

  /*
   * 지운 댓글은 답글이 달려 있을 때만 자리를 남긴다.
   *
   * 원래 뜻은 "지운 것을 통째로 없애면 그 아래 답글이 무엇에 대한 답인지 알 수
   * 없다" 였다. 그 걱정은 답글이 있을 때만 성립한다. 답글 없는 것까지 남기면
   * 아무도 안 읽을 "지워진 댓글입니다" 만 쌓인다.
   */
  const roots = all.filter(
    (c) => !c.parent_id && (!c.deleted_at || repliesOf(c.id).length > 0),
  );

  // 개수는 남아 있는 것만. 목록의 댓글 수(post_list)도 같은 기준이다.
  const liveCount = all.filter((c) => !c.deleted_at).length;

  /*
     처음 받았을 때 있던 댓글들. 그 뒤에 생긴 것(방금 내가 단 것)만 올라오며
     나타난다. 화면이 열릴 때 있던 것까지 움직이면 읽기 전에 글이 흔들린다.
     움직임이 끝날 만큼 기다린 뒤에 "본 것" 으로 옮긴다 - 그 사이에 다시 그려져도
     같은 댓글이 두 번 올라오지 않는다.
  */
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!comments) return;
    if (seen.current === null) {
      seen.current = new Set(comments.map((c) => c.id));
      return;
    }
    const t = window.setTimeout(() => {
      seen.current = new Set(comments.map((c) => c.id));
    }, 700);
    return () => window.clearTimeout(t);
  }, [comments]);
  const isNew = (id: string) => seen.current !== null && !seen.current.has(id);

  const one = (c: Comment, isReply: boolean) => (
    <B.Comment key={c.id} $reply={isReply} data-new={isNew(c.id) ? "" : undefined}>
      {c.deleted_at ? (
        /* 지운 자리에는 누가 썼는지 적지 않는다. 남기는 것은 답글이 매달릴
           자리뿐이고, 지운 사람을 알릴 이유는 없다. */
        <p className="gone">지워진 댓글입니다.</p>
      ) : (
        <>
          <header>
            <Link href={`/members/people/${c.author_id}`}>
              {authorText(c.author?.name ?? null, c.author?.generation ?? null)}
            </Link>
            <span>{whenText(c.created_at)}</span>
            <B.CommentActions>
              {!isReply && (
                <button
                  type="button"
                  aria-pressed={replyTo === c.id}
                  onClick={() => {
                    setReplyTo(replyTo === c.id ? null : c.id);
                    setReply("");
                  }}
                >
                  답글
                </button>
              )}
              {(c.author_id === meId || isAdmin) && (
                <button type="button" onClick={() => setAskRemove(c.id)}>
                  지우기
                </button>
              )}
            </B.CommentActions>
          </header>
          <p>{c.body}</p>
        </>
      )}

      {repliesOf(c.id).map((r) => one(r, true))}

      {!isReply && replyTo === c.id && (
        <B.ReplyForm onSubmit={(e) => send(e, c.id)}>
          <GrowText
            label="답글"
            value={reply}
            onChange={setReply}
            placeholder={`${c.author?.name?.trim() || "이 댓글"}에 답글을 적어 주세요`}
            rows={2}
          />
          <U.Actions $end>
            <U.Small type="button" onClick={() => setReplyTo(null)}>
              취소
            </U.Small>
            <U.Small type="submit" $ink disabled={busy || !reply.trim()}>
              {busy ? "올리는 중" : "답글 올리기"}
            </U.Small>
          </U.Actions>
        </B.ReplyForm>
      )}
    </B.Comment>
  );

  return (
    <B.Block>
      <U.SectionHead>
        댓글{liveCount > 0 && <span>{liveCount}</span>}
      </U.SectionHead>

      {loadError ? (
        <U.Notice $bad style={{ marginTop: 16 }}>
          댓글을 불러오지 못했습니다. {loadError}
        </U.Notice>
      ) : (
        <Swap
          ready={comments !== null}
          skeleton={
            <div style={{ padding: "22px 0" }}>
              <U.Line $w="120px" $h={13} />
              <U.Line $w="70%" $h={15} style={{ marginTop: 12 }} />
            </div>
          }
        >
          {roots.length > 0 && <div>{roots.map((c) => one(c, false))}</div>}
        </Swap>
      )}

      <Confirm
        open={askRemove !== null}
        tone="danger"
        title="댓글을 지웁니다"
        detail="답글이 달려 있으면 자리는 남고 내용만 지워집니다."
        confirmLabel="지우기"
        onConfirm={() => askRemove && remove(askRemove)}
        onCancel={() => setAskRemove(null)}
      />

      <B.CommentForm onSubmit={(e) => send(e, null)}>
        <GrowText
          label="댓글"
          value={body}
          onChange={setBody}
          // 댓글이 하나도 없을 때의 안내는 따로 줄을 세우지 않고 칸 안에서 한다.
          placeholder={comments !== null && liveCount === 0 ? "첫 댓글을 남겨 보세요" : "댓글을 적어 주세요"}
          rows={2}
        />
        {error && (
          <U.Notice $bad role="alert">
            {error}
          </U.Notice>
        )}
        <U.Actions $end>
          <U.Ink type="submit" disabled={busy || !body.trim()}>
            {busy ? "올리는 중" : "댓글 올리기"}
          </U.Ink>
        </U.Actions>
      </B.CommentForm>
    </B.Block>
  );
}
