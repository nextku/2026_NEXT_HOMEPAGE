import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { X } from "@phosphor-icons/react/dist/csr/X";
import type { JSONContent } from "@tiptap/react";
import Head from "next/head";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useRef, useState } from "react";

import Select from "components/demoday/ui/Select";
import DateField from "components/members/DateField";
import MembersLayout from "components/members/Shell";
import { fetchBoards, fetchPost, type Board } from "lib/community";
import { excerptFrom, firstImage, isEmptyDoc } from "lib/editor";
import { createClient } from "lib/supabase/client";
import { useAuth } from "lib/supabase/useAuth";
import * as D from "styles/demoday/doc";
import * as B from "styles/members/board";
import * as E from "styles/members/editor";
import * as U from "styles/members/ui";

/*
 * 편집기는 브라우저에서만 뜬다. 서버에서 그리면 hydration 이 어긋나고,
 * 읽기만 하는 사람에게 편집기 코드를 내려보낼 이유도 없다.
 */
const PostEditor = dynamic(() => import("components/editor/PostEditor"), {
  ssr: false,
  loading: () => <E.EditorShell aria-busy="true" />,
});

/**
 * 글쓰기 · 고치기.
 *
 * ?id= 가 있으면 고치는 것이고 없으면 새 글이다. 화면이 거의 같아서 나누면
 * 같은 코드를 두 번 손봐야 한다.
 *
 * 쓰던 글은 브라우저에 임시 저장한다. 실수로 새로고침하거나 뒤로 가면 전부
 * 사라지는데, 긴 글일수록 그 손실이 크다.
 */

const DRAFT_KEY = "nextku_draft";

/** "오후 3:07" 처럼. 방금인지 아까인지 알 수 있어야 저장을 믿는다. */
function stamp() {
  return new Date().toLocaleTimeString("ko-KR", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function Write() {
  const router = useRouter();
  const { session, profile, loading, isApproved, isAdmin } = useAuth();

  const editId = (router.query.id as string) || null;
  const queryBoard = (router.query.board as string) || null;

  const [boards, setBoards] = useState<Board[]>([]);
  const [boardId, setBoardId] = useState("");
  const [title, setTitle] = useState("");
  const [doc, setDoc] = useState<JSONContent | null>(null);
  const [company, setCompany] = useState("");
  const [deadline, setDeadline] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  /*
   * 글이 올라갔는가. 자동 저장이 이 뒤에 깨어나면 아무것도 쓰지 않는다.
   * state 가 아니라 ref 인 이유는, 이미 예약된 타이머 안에서 최신 값을 봐야
   * 하기 때문이다. state 는 그 타이머가 만들어질 때의 값으로 굳는다.
   */
  const posted = useRef(false);
  /*
   * 가장 최근 값. 화면을 떠날 때 쓰는 정리 함수는 만들어질 당시의 state 를
   * 붙들고 있으므로, 최신 값은 여기서 꺼내야 한다.
   */
  const latest = useRef({ title: "", doc: null as JSONContent | null, boardId: "" });
  const [savedNote, setSavedNote] = useState("");
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  useEffect(() => {
    if (!isApproved) return;
    fetchBoards().then(setBoards);
  }, [isApproved]);

  // 고치는 경우에는 기존 글을, 새 글이면 남아 있던 임시 저장을 불러온다.
  useEffect(() => {
    if (!isApproved || !router.isReady || ready) return;

    if (editId) {
      fetchPost(editId).then((p) => {
        if (p) {
          putBoard(p.board_id);
          putTitle(p.title);
          putDoc(p.content);
          setCompany(p.company ?? "");
          setDeadline(p.deadline ?? "");
        }
        setReady(true);
      });
      return;
    }

    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        putTitle(d.title ?? "");
        putDoc(d.doc ?? null);
        putBoard(d.boardId ?? "");
        setSavedNote("쓰던 글을 이어서 엽니다");
      }
    } catch {
      // 저장소를 못 읽어도 새 글로 시작하면 된다.
    }
    setReady(true);
  }, [isApproved, router.isReady, editId, ready]);

  /*
   * 값을 바꾸는 자리에서 ref 도 함께 갱신한다.
   *
   * 렌더가 끝난 뒤에만 담아두면, 지우고 곧바로 나가는 경우에 그 렌더가 일어나기
   * 전에 화면이 사라져 옛 값이 저장된다. state 와 ref 를 같은 자리에서 함께
   * 옮겨야 떠나는 순간의 값이 언제나 맞는다.
   */
  const putTitle = (v: string) => {
    latest.current.title = v;
    setTitle(v);
  };
  const putDoc = (v: JSONContent | null) => {
    latest.current.doc = v;
    setDoc(v);
  };
  const putBoard = (v: string) => {
    latest.current.boardId = v;
    setBoardId(v);
  };

  /*
     게시판이 아직 안 정해졌으면 주소의 값, 그것도 없으면 이 사람이 쓸 수 있는 첫 판.

     예전에는 무조건 첫 판이었다. 첫 판은 운영진만 쓰는 공지라서, 일반 학회원이
     전체 목록에서 글쓰기를 누르면 공지가 골라진 채로 열리고 올리기 단추가 이유도
     없이 꺼져 있었다. 쓸 수 없는 판을 기본으로 고르지 않는다.
  */
  useEffect(() => {
    if (boardId || boards.length === 0) return;
    const found = queryBoard && boards.find((b) => b.slug === queryBoard);
    const open = boards.find((b) => b.write_role === "member" || isAdmin);
    putBoard((found || open || boards[0]).id);
  }, [boards, boardId, queryBoard, isAdmin]);

  /*
   * 임시 저장.
   *
   * 고치는 중일 때는 하지 않는다 — 원본과 섞이면 되돌리기 어렵다.
   *
   * 쓰는 일이 세 갈래다. 타자가 멎으면 자동으로, 화면을 떠날 때 한 번 더,
   * 그리고 사람이 직접 누를 때. 자동만 두었더니 지우고 곧바로 나가는 경우를
   * 놓쳤다 — 800ms 를 기다리는 사이에 화면이 사라지면서 타이머가 취소되어,
   * "비웠다" 가 저장되지 않고 지우기 전 글이 그대로 남았다.
   */
  const save = useCallback(() => {
    if (editId || posted.current) return;
    const { title: t, doc: d, boardId: b } = latest.current;
    try {
      // 다 지운 것도 뜻이다. 비었으면 비었다고 적는다.
      if (!t.trim() && isEmptyDoc(d)) {
        localStorage.removeItem(DRAFT_KEY);
        setSavedNote("");
        return;
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: t, doc: d, boardId: b }));
      setSavedNote(`임시 저장됨 · ${stamp()}`);
    } catch {
      // 저장 못 해도 글 쓰는 데는 지장이 없다.
    }
  }, [editId]);

  // 타자가 멎으면.
  useEffect(() => {
    if (!ready || editId || posted.current) return;
    const t = setTimeout(save, 800);
    return () => clearTimeout(t);
  }, [title, doc, boardId, ready, editId, save]);

  /*
   * 떠날 때 한 번 더.
   *
   * 이 효과는 마운트와 언마운트에만 돈다. 그래서 정리 함수가 곧 "화면을
   * 떠나는 순간" 이고, 그때 ref 에 담긴 가장 최근 값을 쓴다. state 를 그대로
   * 읽으면 마운트 시점의 빈 값이 굳어 오히려 지운 것처럼 저장된다.
   *
   * 탭을 닫거나 새로고침하는 것은 언마운트가 아니므로 따로 받는다.
   */
  useEffect(() => {
    if (editId) return;
    const onLeave = () => save();
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("beforeunload", onLeave);
      if (!ready) return;
      save();
    };
  }, [editId, ready, save]);

  // 제목 칸이 내용에 따라 늘어나게. 두 줄짜리 제목이 잘리면 안 된다.
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  const board = boards.find((b) => b.id === boardId);
  const isCareer = board?.slug === "career";
  const canWrite = !board || board.write_role === "member" || isAdmin;

  const submit = async () => {
    if (busy) return;
    if (!title.trim()) {
      setError("제목을 적어주세요.");
      // 올리기는 화면 아래에 붙어 있다. 무엇이 비었는지 그 칸으로 데려가 보여준다.
      titleRef.current?.focus();
      return;
    }
    if (isEmptyDoc(doc)) {
      setError("내용을 적어주세요.");
      return;
    }

    setBusy(true);
    setError("");

    const supabase = createClient();
    const payload = {
      board_id: boardId,
      title: title.trim(),
      content: doc,
      // 목록에서 쓸 조각은 저장할 때 만들어 둔다. 열 때마다 본문을 훑지 않도록.
      excerpt: excerptFrom(doc!),
      cover_url: firstImage(doc!),
      body: excerptFrom(doc!, 2000),
      company: company.trim() || null,
      deadline: deadline || null,
      category: (board?.slug === "career" ? "job" : "notice") as string,
    };

    const res = editId
      ? await supabase
          .from("posts")
          .update(payload)
          .eq("id", editId)
          .select("id")
          .maybeSingle()
      : await supabase
          .from("posts")
          .insert({ ...payload, author_id: session!.user.id })
          .select("id")
          .maybeSingle();

    if (res.error || !res.data) {
      setError("올리지 못했습니다. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }

    // 지우기 전에 표시한다. 예약돼 있던 자동 저장이 이 뒤에 깨어나도 쓰지 않는다.
    posted.current = true;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* 지우지 못해도 다음 글에서 덮인다 */
    }
    router.replace(`/members/${res.data.id}`);
  };

  if (loading || !session || !profile) {
    // 글쓰기 화면과 같은 조판의 자리 표시: 돌아가기, 올릴 곳, 제목, 도구 막대, 본문.
    return (
      <U.Page aria-busy="true">
        <B.TopRow />
        <U.Line $w="150px" $h={34} style={{ marginTop: 26 }} />
        <U.Line $w="46%" $h={40} style={{ marginTop: 30 }} />
        <U.Line $w="100%" $h={46} style={{ marginTop: 26, borderRadius: 999 }} />
        <U.Line $w="92%" $h={15} style={{ marginTop: 40 }} />
        <U.Line $w="74%" $h={15} style={{ marginTop: 16 }} />
      </U.Page>
    );
  }

  if (!isApproved) {
    return (
      <U.Narrow>
        <U.Title>아직 글을 쓸 수 없습니다</U.Title>
        <U.Lead>운영진 승인이 끝나면 글쓰기가 열립니다.</U.Lead>
        <U.Actions style={{ marginTop: 28 }}>
          <U.Go type="button" onClick={() => router.push("/members")}>
            돌아가기
          </U.Go>
        </U.Actions>
      </U.Narrow>
    );
  }

  const writable = boards.filter((b) => b.write_role === "member" || isAdmin);

  return (
    <>
      <Head>
        <title>{editId ? "글 고치기" : "글쓰기"} | NEXT</title>
        <meta name="robots" content="noindex" />
      </Head>

      <U.Page>
        <B.TopRow>
          <U.Quiet type="button" onClick={() => router.back()}>
            <ArrowLeft size={16} weight="bold" />
            돌아가기
          </U.Quiet>
        </B.TopRow>

        {/*
           올릴 곳은 설정이다. 이 화면의 일은 제목과 본문이므로, 이름표와 값을 한 줄에
           놓아 자리를 덜 쓴다. 채용 글의 회사와 마감도 좁은 화면에서 한 줄에 선다.
        */}
        <B.WriteMeta>
          <B.WritePick>
            <span>올릴 곳</span>
            {/* 판 목록이 오기 전에는 고를 것이 없다. 자리만 지킨다. */}
            {writable.length > 0 && boardId ? (
              <Select
                label="게시판"
                value={boardId}
                options={
                  // 고치는 글이 운영진만 쓰는 판에 있으면 목록에 없을 수 있다. 그 판도 보여준다.
                  (writable.some((b) => b.id === boardId)
                    ? writable
                    : boards.filter((b) => b.id === boardId || writable.includes(b))
                  ).map((b) => ({ value: b.id, label: b.name }))
                }
                onChange={(v) => putBoard(v)}
              />
            ) : (
              <U.Line $w="96px" $h={34} style={{ borderRadius: 999 }} />
            )}
          </B.WritePick>

          {isCareer && (
            <B.WriteFacts>
              <U.Field>
                <span>회사 · 기관</span>
                <U.Input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="비워 두어도 됩니다"
                  maxLength={40}
                />
              </U.Field>
              <U.FieldBox>
                <span>마감</span>
                <DateField label="마감" value={deadline} onChange={setDeadline} />
              </U.FieldBox>
            </B.WriteFacts>
          )}
        </B.WriteMeta>

        <B.TitleInput
          ref={titleRef}
          value={title}
          onChange={(e) => {
            putTitle(e.target.value);
            if (error) setError("");
          }}
          placeholder="제목"
          aria-label="제목"
          rows={1}
          maxLength={120}
        />

        <div style={{ marginTop: 18 }}>
          {ready && <PostEditor value={doc} onChange={putDoc} userId={session.user.id} />}
        </div>

        <D.DockSpace />
      </U.Page>

      {/*
        올리기는 아래 막대에 둔다. 트래커와 같은 자리다 - 글을 쓰는 화면에서
        "다 썼다" 는 늘 같은 곳에 있어야 한다. 긴 글을 쓰다가 위로 올라갈 필요도 없다.

        임시 저장 단추는 두지 않는다. 쓰는 대로 저장되고 떠날 때 한 번 더 저장되므로
        누를 일이 없는 단추였고, 그 옆의 "쓰는 대로 저장됩니다" 와 서로 다른 말을 했다.
        대신 언제 저장됐는지를 막대에 적는다.
      */}
      <D.DockWrap>
        {/* 못 올린 이유는 막대 바로 위에 뜬다. 글 끝에 두면 아래 막대를 누른 사람에게 보이지 않는다. */}
        {error && (
          <D.DockNote role="alert">
            <span>{error}</span>
            <button type="button" aria-label="닫기" onClick={() => setError("")}>
              <X size={15} weight="bold" />
            </button>
          </D.DockNote>
        )}
        <D.Dock role="region" aria-label="올리기">
          <D.DockText>
            <b>
              {editId
                ? "글 고치기"
                : board
                  ? `${board.name}에 올립니다`
                  : "\u00a0"}
            </b>
            {!canWrite
              ? "이 판에는 운영진만 쓸 수 있습니다"
              : editId
                ? "수정 완료를 눌러야 반영됩니다"
                : savedNote || "쓰는 대로 이 브라우저에 저장됩니다"}
          </D.DockText>
          <D.Primary type="button" onClick={submit} disabled={busy || !canWrite}>
            {busy ? "올리는 중" : editId ? "수정 완료" : "올리기"}
          </D.Primary>
        </D.Dock>
      </D.DockWrap>
    </>
  );
}

Write.getLayout = (page: React.ReactElement) => <MembersLayout>{page}</MembersLayout>;
