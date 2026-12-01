import React, { useEffect, useRef, useState } from "react";
import useSWR from "swr";

import PersonChip from "components/demoday/people/PersonChip";
import GrowText from "components/demoday/ui/GrowText";
import Segmented from "components/demoday/ui/Segmented";
import Select, { type Option } from "components/demoday/ui/Select";
import { useDemoday, useNow } from "lib/demoday/context";
import { agoText } from "lib/demoday/time";
import {
  SECTIONS,
  type Comment,
  type Overview,
  type Round,
  type SectionKey,
  type Team,
} from "lib/demoday/types";
import * as C from "styles/demoday/comments";
import * as D from "styles/demoday/doc";
import { Line } from "styles/demoday/shell";

/**
 * 트래커 아래의 댓글.
 *
 * 누가 보는 말인지가 때에 따라 다르다.
 *   공개 전  팀 안에서만 주고받는다. 이때 적은 말은 공개된 뒤에도 팀만 본다 -
 *           쓰는 동안의 메모가 어느 날 전체에 열리면 아무도 편하게 적지 못한다.
 *   공개 뒤  모든 학회원이 남기고 읽는다. 팀 사람은 팀만 보는 말도 계속 남길 수 있다.
 *
 * 그래서 쓰는 자리 바로 옆에 "누가 봅니다" 를 늘 적어 둔다. 막는 것은 서버가
 * 하지만(정책), 무엇이 누구에게 보이는지는 화면이 말해 줘야 한다.
 *
 * 답글은 한 단계만 둔다. 서른 명이 쓰는 곳에서 그보다 깊어지면 읽는 순서를 잃는다.
 */
type Props = {
  data: Overview;
  round: Round;
  team: Team;
  reportId: string;
};

type Scope = Comment["scope"];
type Draft = { body: string; scope: Scope; parentId: string | null; section: SectionKey | null };

const WHOLE = "whole";
type SectionChoice = SectionKey | typeof WHOLE;

const SECTION_OPTIONS: Option<SectionChoice>[] = [
  { value: WHOLE, label: "글 전체" },
  ...SECTIONS.map((s) => ({ value: s.key, label: `${s.no} ${s.title}` })),
];

const AUDIENCE: Record<Scope, string> = {
  team: "팀만 봅니다",
  all: "모든 학회원이 봅니다",
};

/*
 * 시각으로 견준다. 글자로 견주면 안 된다 - 서버가 준 것(+00:00), 먼저 화면에 올린
 * 것(Z), 견본(+09:00)의 적는 법이 달라서 늦게 쓴 댓글이 위로 올라갔다.
 */
const byTime = (a: Comment, b: Comment) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
/** 서버가 받아 주기 전의 댓글. 먼저 화면에 올려 둔 것이다. */
const isPending = (c: Comment) => c.id.startsWith("temp-");

export default function Comments({ data, round, team, reportId }: Props) {
  const { store } = useDemoday();
  const now = useNow();
  const { viewer, people } = data;
  const mine = viewer.teamId === team.id;
  const published = !!round.publishedAt;

  const {
    data: list,
    error: loadError,
    mutate,
  } = useSWR(["dd/comments", reportId], () => store.comments(reportId));
  /*
     먼저 올린 댓글과 서버가 돌려준 댓글을 같은 줄로 잇는다. 서버가 번호를 새로
     매기는데, 그 번호를 그대로 줄의 열쇠로 쓰면 줄이 걷혔다가 다시 세워져서
     "남기는 중" 에서 "남겼다" 로 넘어가는 것이 이어지지 않고 깜빡인다.
  */
  const alias = useRef(new Map<string, string>());
  const keyOf = (c: Comment) => alias.current.get(c.id) ?? c.id;
  /* 목록이 처음 온 직후인가. 그때만 줄이 차례로 올라온다. */
  const [fresh, setFresh] = useState(true);
  const loaded = list !== undefined;
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => setFresh(false), 900);
    return () => window.clearTimeout(timer);
  }, [loaded]);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  /** 지울지 한 번 더 묻는 중인 댓글. */
  const [asking, setAsking] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [failed, setFailed] = useState("");

  // 공개 전에는 팀만 주고받는다. 남의 팀 글에서는 구역 자체를 그리지 않는다.
  if (!mine && !published) return null;

  /*
     먼저 화면에 올리고, 서버가 거절하면 되돌린다(DESIGN.md 10). 끝난 뒤에는 한 번
     다시 읽는다 - 그 사이에 다른 사람이 남긴 것이 내가 쥔 목록에는 없을 수 있다.
  */
  const add = async (draft: Draft) => {
    const temp: Comment = {
      id: `temp-${Date.now()}`,
      reportId,
      parentId: draft.parentId,
      authorId: viewer.id,
      scope: draft.scope,
      section: draft.section,
      body: draft.body,
      deletedAt: null,
      createdAt: now.toISOString(),
    };
    await mutate(
      async (cur) => {
        const saved = await store.addComment({ reportId, ...draft });
        alias.current.set(saved.id, temp.id);
        return [...(cur ?? []), saved];
      },
      {
        optimisticData: (cur) => [...(cur ?? []), temp],
        rollbackOnError: true,
        revalidate: true,
      },
    );
  };

  const remove = async (id: string) => {
    const at = now.toISOString();
    const mark = (cur?: Comment[]) =>
      (cur ?? []).map((c) => (c.id === id ? { ...c, deletedAt: at } : c));
    setRemoving(true);
    setFailed("");
    try {
      await mutate(
        async (cur) => {
          await store.removeComment(id);
          return mark(cur);
        },
        { optimisticData: mark, rollbackOnError: true, revalidate: true },
      );
    } catch (e) {
      setFailed(e instanceof Error ? e.message : "댓글을 지우지 못했습니다.");
    } finally {
      setRemoving(false);
      setAsking(null);
    }
  };

  const all = list ?? [];
  const alive = all.filter((c) => !c.deletedAt);
  const repliesOf = (id: string) => alive.filter((c) => c.parentId === id).sort(byTime);
  // 지운 댓글은 사라진다. 답글이 달려 있을 때만 자리를 남긴다 - 답글이 무엇에 답한 것인지 보여야 한다.
  const tops = all
    .filter((c) => !c.parentId)
    .sort(byTime)
    .filter((c) => !c.deletedAt || repliesOf(c.id).length > 0);

  const canRemove = (c: Comment) => !isPending(c) && (c.authorId === viewer.id || viewer.isAdmin);
  // 공개 전의 팀 글에는 팀만 쓴다(위에서 걸렀다). 공개 뒤에는 누구나 쓴다.
  const scopes: Scope[] = published ? (mine ? ["all", "team"] : ["all"]) : ["team"];
  // 팀만 보는 말에는 팀 사람만 답한다.
  const canReplyTo = (c: Comment) => !isPending(c) && !c.deletedAt && (c.scope === "all" || mine);

  // 누가 보는 자리인지만 말한다. 글이 공개됐는지는 머리가 이미 말했다.
  const lead = !published
    ? "팀 안에서만 주고받습니다. 여기 적은 말은 글이 공개된 뒤에도 팀만 봅니다."
    : mine
      ? "모든 학회원이 읽고 남깁니다. 공개 전에 팀 안에서 나눈 말은 지금도 팀만 봅니다."
      : "남긴 댓글은 이름과 함께 모든 학회원이 봅니다.";

  const head = (c: Comment) => {
    const who = people[c.authorId];
    const sec = SECTIONS.find((s) => s.key === c.section);
    return (
      <C.Who>
        <b>
          <PersonChip id={c.authorId} name={who?.name} />
        </b>
        {who?.label && <span>{who.label}</span>}
        <time dateTime={c.createdAt}>
          {isPending(c) ? "남기는 중" : agoText(c.createdAt, now)}
        </time>
        {sec && (
          <C.Tag type="button" onClick={() => goTo(sec.key)}>
            {sec.no} {sec.title}
          </C.Tag>
        )}
        {/* 공개된 글에서만 적는다. 공개 전에는 전부 팀만 보는 말이라 적을 필요가 없다. */}
        {published && c.scope === "team" && <em>팀만 봄</em>}
      </C.Who>
    );
  };

  const tools = (c: Comment, top: boolean) => {
    if (isPending(c)) return null;
    if (asking === c.id) {
      return (
        <C.Tools role="group" aria-label="댓글 지우기 확인">
          <span>이 댓글을 지울까요?</span>
          <C.Tool type="button" disabled={removing} onClick={() => setAsking(null)}>
            취소
          </C.Tool>
          <C.Tool type="button" $strong disabled={removing} onClick={() => void remove(c.id)}>
            지우기
          </C.Tool>
        </C.Tools>
      );
    }
    const reply = top && canReplyTo(c);
    const del = canRemove(c);
    if (!reply && !del) return null;
    return (
      <C.Tools>
        {reply && (
          <C.Tool
            type="button"
            aria-expanded={replyTo === c.id}
            onClick={() => setReplyTo((cur) => (cur === c.id ? null : c.id))}
          >
            답글
          </C.Tool>
        )}
        {del && (
          <C.Tool type="button" onClick={() => setAsking(c.id)}>
            지우기
          </C.Tool>
        )}
      </C.Tools>
    );
  };

  return (
    <C.Wrap>
      <D.Section aria-labelledby="sec-comments">
        <C.Head id="sec-comments">
          댓글
          {alive.length > 0 && (
            <C.Count>
              {alive.length}
              {/* 읽어 줄 때 "댓글3" 이 아니라 "댓글 3개" 로 읽히게 한다. */}
              <C.Hidden>개</C.Hidden>
            </C.Count>
          )}
        </C.Head>
        <D.Sheet>
          <C.Lead>{lead}</C.Lead>

          {loadError ? (
            <C.Bad role="alert">
              {loadError instanceof Error ? loadError.message : "댓글을 불러오지 못했습니다."}
            </C.Bad>
          ) : list === undefined ? (
            // 댓글 두 개의 자리: 이름 줄과 본문 줄. 읽어 오면 같은 간격의 줄이 선다.
            <div aria-busy="true" style={{ padding: "30px 0 18px" }}>
              <Line $w="150px" $h={14} />
              <Line $w="78%" $h={15} style={{ marginTop: 12 }} />
              <Line $w="120px" $h={14} style={{ marginTop: 46 }} />
              <Line $w="56%" $h={15} style={{ marginTop: 12 }} />
            </div>
          ) : (
            tops.length > 0 && (
              <C.List $fresh={fresh}>
                {tops.map((c) => {
                  const replies = repliesOf(c.id);
                  return (
                    <C.Item
                      key={keyOf(c)}
                      $pending={isPending(c)}
                      data-new={isPending(c) ? "" : undefined}
                    >
                      {c.deletedAt ? (
                        <C.Gone>지운 댓글입니다</C.Gone>
                      ) : (
                        <>
                          {head(c)}
                          <C.Body>{c.body}</C.Body>
                          {tools(c, true)}
                        </>
                      )}

                      {(replies.length > 0 || replyTo === c.id) && (
                        <C.Replies>
                          {replies.map((r) => (
                            <C.Reply
                              key={keyOf(r)}
                              $pending={isPending(r)}
                              data-new={isPending(r) ? "" : undefined}
                            >
                              {head(r)}
                              <C.Body>{r.body}</C.Body>
                              {tools(r, false)}
                            </C.Reply>
                          ))}
                          {replyTo === c.id && (
                            <li>
                              <Composer
                                reply
                                scopes={[c.scope]}
                                onSend={async (d) => {
                                  await add({ ...d, parentId: c.id, section: null });
                                  setReplyTo(null);
                                }}
                                onCancel={() => setReplyTo(null)}
                              />
                            </li>
                          )}
                        </C.Replies>
                      )}
                    </C.Item>
                  );
                })}
              </C.List>
            )
          )}
          {failed && <C.Bad role="alert">{failed}</C.Bad>}

          <Composer
            scopes={scopes}
            first={list !== undefined && tops.length === 0}
            onSend={(d) => add({ ...d, parentId: null })}
          />
        </D.Sheet>
      </D.Section>
    </C.Wrap>
  );
}

/** 댓글에 적힌 항목으로 올라간다. 떠 있는 내비게이션에 가리지 않을 만큼 띄운다. */
function goTo(key: SectionKey) {
  const el = document.getElementById(`sec-${key}`);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: el.getBoundingClientRect().top + window.scrollY - 110,
    behavior: reduce ? "auto" : "smooth",
  });
}

/* ─── 쓰는 자리 ───────────────────────────────────────────────────────── */

/**
 * 댓글이나 답글을 쓰는 자리.
 *
 * 보내면 글상자를 바로 비운다(먼저 화면에 올리므로). 서버가 거절하면 쓴 글을
 * 글상자에 되돌려 놓고 이유를 그 아래에 적는다 - 다시 치게 하지 않는다.
 */
function Composer({
  reply = false,
  scopes,
  first = false,
  onSend,
  onCancel,
}: {
  reply?: boolean;
  /** 고를 수 있는 범위. 하나뿐이면 고르는 칸 없이 문장으로만 알린다. */
  scopes: Scope[];
  /** 첫 댓글을 기다리는 자리인가. 안내 글을 달리한다. */
  first?: boolean;
  onSend: (draft: { body: string; scope: Scope; section: SectionKey | null }) => Promise<void>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState("");
  const [scope, setScope] = useState<Scope>(scopes[0]);
  const [section, setSection] = useState<SectionChoice>(WHOLE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);

  // 고를 수 있는 범위가 바뀌면(보는 동안 공개되면) 없는 범위를 쥐고 있지 않게 한다.
  const allowed = scopes.includes(scope) ? scope : scopes[0];

  // 답글은 눌러서 여는 자리다. 열리면 바로 칠 수 있게 한다.
  useEffect(() => {
    if (reply) box.current?.querySelector("textarea")?.focus();
  }, [reply]);

  const body = text.trim();

  const send = async () => {
    if (!body || busy) return;
    const kept = text;
    setBusy(true);
    setError("");
    setText("");
    try {
      await onSend({ body, scope: allowed, section: section === WHOLE ? null : section });
      setSection(WHOLE);
    } catch (e) {
      setText(kept);
      setError(e instanceof Error ? e.message : "댓글을 남기지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <C.Composer $reply={reply}>
      {/* 글상자는 글쇠 이벤트를 내보내지 않는다. 감싼 칸에서 올라오는 것을 받는다. */}
      <div
        ref={box}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            void send();
          }
        }}
      >
        <GrowText
          label={reply ? "답글" : "댓글"}
          value={text}
          onChange={setText}
          rows={reply ? 2 : 3}
          // DB 는 4000자까지 받는다. 댓글은 그보다 짧게 끊는다.
          maxLength={2000}
          placeholder={
            reply
              ? "답글을 적어 주세요."
              : first
                ? "첫 댓글을 남겨 주세요. 궁금한 것이나 더 알고 싶은 숫자를 물어봐도 좋습니다."
                : "궁금한 것이나 더 알고 싶은 숫자를 적어 주세요."
          }
        />
      </div>

      <C.Bar>
        <C.Options>
          {!reply && (
            <Select
              label="어느 항목에 대한 말인지"
              value={section}
              options={SECTION_OPTIONS}
              onChange={setSection}
            />
          )}
          {scopes.length > 1 ? (
            <C.ScopePick>
              <Segmented
                label="누가 보는지"
                value={allowed}
                options={[
                  { value: "all", label: "모든 학회원" },
                  { value: "team", label: "팀만" },
                ]}
                onChange={setScope}
              />
            </C.ScopePick>
          ) : null}
          <C.Audience aria-live="polite">{AUDIENCE[allowed]}</C.Audience>
        </C.Options>

        <C.Buttons>
          {onCancel && (
            <C.Cancel type="button" disabled={busy} onClick={onCancel}>
              취소
            </C.Cancel>
          )}
          <C.Send type="button" disabled={!body || busy} onClick={() => void send()}>
            {reply ? "답글 남기기" : "댓글 남기기"}
          </C.Send>
        </C.Buttons>
      </C.Bar>
      {error && <C.Bad role="alert">{error}</C.Bad>}
    </C.Composer>
  );
}
