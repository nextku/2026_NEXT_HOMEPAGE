import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { Check as CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import Head from "next/head";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PEOPLE_INFORMATION } from "constants/people";
import { CountUp } from "components/demoday/ui/Motion";
import DailyChart from "components/member/DailyChart";
import Generations from "components/member/Generations";
import HomecomingStats from "components/member/HomecomingStats";
import LiveNow from "components/member/LiveNow";
import StatsSkeleton from "components/member/StatsSkeleton";
import { memberTags } from "lib/memberLabel";
import { parseRoster, type RosterParse } from "lib/roster";
import Check from "components/members/Check";
import Confirm from "components/members/Confirm";
import MembersLayout, { announceChange } from "components/members/Shell";
import Swap from "components/members/Swap";
import { useEnter } from "components/members/useEnter";
import { createClient } from "lib/supabase/client";
import {
  signOut,
  transferOwnership,
  useAuth,
  type Profile,
} from "lib/supabase/useAuth";
import * as S from "styles/members/admin";
import * as C from "styles/members/controls";
import * as U from "styles/members/ui";

/**
 * 운영진 페이지.
 *
 * 하는 일은 하나다 — 가입 신청이 진짜 학회원인지 판단해 승인하거나 거절한다.
 * 그 판단을 빠르게 하도록 constants/people.ts 명단과 자동으로 대조해 결과를
 * 행마다 붙인다. 대조는 참고 자료일 뿐 차단 장치가 아니다. 명단에 없는 기수도
 * 있으므로 최종 판단은 사람이 한다.
 *
 * 이 화면이 열린다고 권한이 생기는 것은 아니다. 승인/거절 쿼리는 RLS 의
 * is_admin() 을 통과해야만 반영된다.
 */

type Tab =
  | "pending"
  | "members"
  | "generations"
  | "roster"
  | "stats"
  | "homecoming";

/*
 * 직책 고르기.
 *
 * 거의 다 이 넷 중 하나다. 매번 타이핑하면 "부대표" 와 "부 대표" 가 섞이고,
 * 그러면 나중에 세거나 거르지 못한다. 다만 팀장처럼 기수마다 생기는 직책이
 * 있어서 마지막에 직접 입력을 남겨둔다.
 *
 * 빈 값이 곧 일반 학회원이다. '학회원' 이라는 직책을 따로 저장하지 않는다.
 */
const TITLE_PRESETS = ["대표", "부대표", "운영진"] as const;

export default function Admin() {
  const router = useRouter();
  const { session, profile, loading, isAdmin, isOwner } = useAuth();
  /*
   * 탭을 주소에 둔다. 상태로만 두면 새로고침할 때마다 첫 탭으로 돌아가고,
   * 통계를 보다가 실수로 새로고침하면 다시 찾아 들어가야 한다.
   * 링크로 특정 탭을 바로 열 수도 있다.
   */
  const tab = ((router.query.tab as string) || "pending") as Tab;
  const setTab = (next: Tab) =>
    router.replace(
      { pathname: "/admin", query: next === "pending" ? {} : { tab: next } },
      undefined,
      { shallow: true },
    );
  const [rows, setRows] = useState<Profile[] | null>(null);

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  const load = useCallback(async () => {
    const { data } = await createClient()
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true });
    setRows((data as Profile[]) ?? []);
    // 승인·거절·수정이 끝나면 내비게이션의 대기 인원과 이름도 다시 읽게 한다.
    announceChange();
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const pending = useMemo(
    () => (rows ?? []).filter((r) => r.status === "pending" && r.generation),
    [rows],
  );
  const members = useMemo(
    () => (rows ?? []).filter((r) => r.status === "approved"),
    [rows],
  );

  /*
   * 이번에 들어와서 본 신청들. 승인하거나 거절해도 줄은 그 자리에 남는다.
   *
   * 예전에는 승인하는 순간 줄이 사라지고 아래 줄이 올라왔다. 다섯 명을 잇달아
   * 처리할 때 손가락 밑의 사람이 바뀌어서, 읽지 않은 사람을 누를 수 있었다.
   * 줄이 남아 있으면 무엇을 했는지도 화면에 남고, 잘못 눌렀을 때 되돌릴 자리도
   * 생긴다. 다시 들어오면 남은 사람만 보인다.
   */
  const [queue, setQueue] = useState<string[]>([]);
  useEffect(() => {
    if (pending.length === 0) return;
    setQueue((q) => {
      const add = pending.map((r) => r.id).filter((id) => !q.includes(id));
      return add.length ? [...q, ...add] : q;
    });
  }, [pending]);
  /** 눌렀지만 아직 확정 전인 것까지 뺀, 정말 남은 사람 수. */
  const [held, setHeld] = useState<Record<string, true>>({});
  const hold = useCallback((id: string, on: boolean) => {
    setHeld((h) => {
      if (on === !!h[id]) return h;
      const next = { ...h };
      if (on) next[id] = true;
      else delete next[id];
      return next;
    });
  }, []);
  const left = pending.filter((r) => !held[r.id]).length;
  const queued = queue
    .map((id) => (rows ?? []).find((r) => r.id === id))
    .filter((r): r is Profile => !!r);

  /*
   * 아직 판단이 안 선 동안에도 Head 는 내보낸다. 여기서 통째로 null 을
   * 돌려주면 정적 HTML 에 noindex 가 빠지는데, 이 주소가 그대로 색인되면
   * 곤란하다. robots.txt 로도 막고 있지만 두 겹으로 둔다.
   */
  const head = (
    <Head>
      <title>운영진 | NEXT</title>
      <meta name="robots" content="noindex" />
    </Head>
  );

  // 로그인 정보를 읽는 동안에는 화면과 같은 조판의 자리 표시를 둔다.
  if (loading || !session) {
    return (
      <>
        {head}
        <U.Frame $wide aria-busy="true">
          <U.Head>
            <U.Line $w="300px" $h={44} />
          </U.Head>
          <U.Shelf>
            <U.Split>
              <U.Rail as="div" aria-hidden>
                {[70, 52, 40, 64, 56].map((w, i) => (
                  <U.Line key={i} $w={`${w}px`} $h={14} style={{ margin: "12px 0" }} />
                ))}
              </U.Rail>
              <S.Pane>
                <RowsSkeleton />
              </S.Pane>
            </U.Split>
          </U.Shelf>
        </U.Frame>
      </>
    );
  }

  if (!isAdmin) {
    return (
      <>
        {head}
        <U.Narrow>
          <U.Title>접근 권한이 없습니다</U.Title>
          <U.Lead>운영진으로 등록된 계정만 볼 수 있는 화면입니다.</U.Lead>
          <U.Actions style={{ marginTop: 28 }}>
            <U.Go type="button" onClick={() => router.push("/members")}>
              게시판으로
            </U.Go>
            <U.Plain type="button" onClick={() => signOut()}>
              로그아웃
            </U.Plain>
          </U.Actions>
        </U.Narrow>
      </>
    );
  }

  /*
   * 승인 대기가 이 화면의 일이고 나머지는 가끔 쓰는 도구다. 그래서 무게가 다르다:
   * 승인 대기는 맨 위에 굵게, 사람을 다루는 도구(학회원, 명단, 기수)가 그 아래
   * 한 묶음, 숫자를 보는 도구(통계)가 마지막 묶음이다.
   */
  const tabs: { key: Tab; label: string; count?: number; group: 0 | 1 | 2 }[] = [
    { key: "pending", label: "승인 대기", count: left, group: 0 },
    { key: "members", label: "학회원", count: members.length, group: 1 },
    { key: "roster", label: "명단 등록", group: 1 },
    { key: "generations", label: "기수", group: 1 },
    { key: "stats", label: "방문 통계", group: 2 },
    { key: "homecoming", label: "홈커밍 통계", group: 2 },
  ];

  /*
   * 머리의 제목이 곧 지금의 상태다. "운영" 이라는 이름 대신 기다리는 사람 수를
   * 적는다 - 이 화면에 들어온 사람이 가장 먼저 알아야 하는 것이다.
   */
  const title =
    tab === "pending" ? (
      rows === null ? (
        "승인 대기"
      ) : left > 0 ? (
        <>
          <em>
            <CountUp value={left} durationMs={420} />
          </em>
          명이 승인을 기다립니다
        </>
      ) : (
        "기다리는 신청이 없습니다"
      )
    ) : tab === "members" ? (
      <>
        학회원 <em>{members.length}</em>명
      </>
    ) : (
      tabs.find((t) => t.key === tab)?.label ?? "운영"
    );

  const lead =
    tab === "pending" && left > 0
      ? "누른 승인과 거절은 5초 동안 되돌릴 수 있습니다."
      : tab === "roster"
        ? "명단을 올려 두면 그 메일로 가입한 사람은 승인을 기다리지 않고 바로 들어옵니다."
        : tab === "generations"
          ? "기수마다 활동 기간과 인원을 봅니다. 활동 중인지는 종료일로 정해집니다."
          : null;

  return (
    <>
      {head}

      <U.Frame $wide>
        <U.Head>
          <U.Over>운영</U.Over>
          <U.Title>{title}</U.Title>
          {lead && <U.Lead>{lead}</U.Lead>}
        </U.Head>

        {/* 옆 단이 설 수 없는 폭에서 도구를 고르는 줄. */}
        <U.Chips $rail role="tablist" aria-label="운영 메뉴">
          {tabs.map((t) => (
            <U.Chip
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              $on={tab === t.key}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {t.count !== undefined && t.count > 0 && <small>{t.count}</small>}
            </U.Chip>
          ))}
        </U.Chips>

        <U.Shelf>
          <U.Split>
            <U.Rail aria-label="운영 메뉴">
              {tabs.map((t, i) => (
                <React.Fragment key={t.key}>
                  {i > 0 && tabs[i - 1].group !== t.group && <U.RailGap />}
                  <U.RailItem
                    type="button"
                    $on={tab === t.key}
                    $lead={t.key === "pending"}
                    aria-current={tab === t.key ? "true" : undefined}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                    {t.count !== undefined && t.count > 0 && <small>{t.count}</small>}
                  </U.RailItem>
                </React.Fragment>
              ))}
            </U.Rail>

            <S.Pane key={tab}>
              {tab === "generations" ? (
                <Generations />
              ) : tab === "roster" ? (
                <RosterForm onSaved={load} />
              ) : tab === "stats" ? (
                <Stats />
              ) : tab === "homecoming" ? (
                <HomecomingStats />
              ) : (
                <Swap ready={rows !== null} skeleton={<RowsSkeleton />}>
                  {tab === "pending" ? (
                    <PendingList
                      rows={queued}
                      reviewerId={profile!.id}
                      onDone={load}
                      onHold={hold}
                      onMembers={() => setTab("members")}
                    />
                  ) : (
                    <MemberList rows={members} meId={profile!.id} isOwner={isOwner} onDone={load} />
                  )}
                </Swap>
              )}
            </S.Pane>
          </U.Split>
        </U.Shelf>
      </U.Frame>
    </>
  );
}

Admin.getLayout = (page: React.ReactElement) => <MembersLayout>{page}</MembersLayout>;

/** 사람 줄 모양의 자리 표시. */
function RowsSkeleton() {
  return (
    <S.Rows as="div" aria-busy="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ padding: "17px 0", borderBottom: "1px solid var(--line)" }}>
          <U.Line $w={`${130 + i * 12}px`} $h={16} />
          <U.Line $w={`${46 - i * 4}%`} $h={12} style={{ marginTop: 10 }} />
        </div>
      ))}
    </S.Rows>
  );
}

/* ─── 승인 대기 목록 ──────────────────────────────────────────────────── */

function PendingList({
  rows,
  reviewerId,
  onDone,
  onHold,
  onMembers,
}: {
  rows: Profile[];
  reviewerId: string;
  onDone: () => void;
  onHold: (id: string, on: boolean) => void;
  onMembers: () => void;
}) {
  const enter = useEnter(rows.length > 0);

  if (rows.length === 0) {
    return (
      <S.Blank>
        {/* 없다는 말은 머리의 제목이 이미 했다. 여기서는 다음에 어떻게 알게 되는지만 적는다. */}
        <p>신청이 들어오면 내비게이션의 운영 옆에 기다리는 사람 수가 뜹니다.</p>
        <U.Plain type="button" onClick={onMembers}>
          학회원 보기
        </U.Plain>
      </S.Blank>
    );
  }

  return (
    <S.Rows {...enter}>
      {rows.map((r) => (
        <PendingRow key={r.id} row={r} reviewerId={reviewerId} onDone={onDone} onHold={onHold} />
      ))}
    </S.Rows>
  );
}

/* ─── 명단 대조 ───────────────────────────────────────────────────────── */

const ROSTER_GENS = Array.from(new Set(PEOPLE_INFORMATION.map((p) => p.gen)));
const ROSTER_MIN = Math.min(...ROSTER_GENS);
const ROSTER_MAX = Math.max(...ROSTER_GENS);

/**
 * tone 은 화면에서의 무게다.
 *   ok   - 명단과 맞는다.
 *   warn - 사람이 확인해야 한다(기수가 다르거나, 그 기수 명단에 이름이 없다).
 *   none - 대조할 명단이 없다. 경고가 아니다.
 */
type MatchResult = { ok: boolean; tone: "ok" | "warn" | "none"; text: string };

/** 이름 표기가 흔들리는 것(공백·가운뎃점)까지 맞춰야 헛것이 안 잡힌다. */
function normalize(s: string) {
  return s.replace(/\s+/g, "").trim();
}

function matchRoster(name: string, generation: number | null): MatchResult {
  const n = normalize(name);
  const sameName = PEOPLE_INFORMATION.filter((p) => normalize(p.name) === n);

  if (generation === null) return { ok: false, tone: "warn", text: "기수를 적지 않았습니다" };

  const exact = sameName.find((p) => p.gen === generation);
  if (exact) {
    return {
      ok: true,
      tone: "ok",
      text: `명단과 일치 · ${exact.gen}기 ${exact.name} · ${exact.department}`,
    };
  }
  if (sameName.length > 0) {
    const gens = sameName.map((p) => `${p.gen}기`).join(", ");
    return { ok: false, tone: "warn", text: `명단에는 ${gens}로 올라 있습니다. 기수를 확인해 주세요` };
  }
  if (generation < ROSTER_MIN || generation > ROSTER_MAX) {
    return {
      ok: false,
      tone: "none",
      text: `사이트 명단은 ${ROSTER_MIN}~${ROSTER_MAX}기뿐이라 ${generation}기는 대조하지 못했습니다`,
    };
  }
  return { ok: false, tone: "warn", text: `${generation}기 명단에 없는 이름입니다. 직접 확인해 주세요` };
}

/* ─── 승인 대기 행 ────────────────────────────────────────────────────── */

/** 누른 뒤 되돌릴 수 있는 시간. 이 안에 되돌리면 아무것도 보내지 않는다. */
const UNDO_MS = 5000;

function PendingRow({
  row,
  reviewerId,
  onDone,
  onHold,
}: {
  row: Profile;
  reviewerId: string;
  onDone: () => void;
  onHold: (id: string, on: boolean) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState("");
  /*
   * 누른 것은 곧바로 화면에 반영하고, 실제로 보내는 것은 몇 초 뒤다.
   *
   *   held   - 눌렀고 아직 보내지 않았다. 되돌리기가 보인다.
   *   saving - 보내는 중.
   *
   * 보내는 내용은 예전과 같다(profiles 한 줄의 status 를 바꾼다). 달라진 것은
   * 보내는 때뿐이다. 잘못 누른 승인을 되돌릴 길이 이 화면에 없었기 때문에,
   * 보내기 전에 잠깐 붙잡아 둔다.
   */
  const [held, setHeld] = useState<"approved" | "rejected" | null>(null);
  const [saving, setSaving] = useState(false);
  /*
     보낸 뒤의 결과. 목록을 다시 받아 올 때까지 잠깐은 받아 둔 줄이 아직 "대기" 라서,
     이것이 없으면 그 사이에 승인 단추가 다시 나타났다 사라진다.
  */
  const [done, setDone] = useState<"approved" | "rejected" | null>(null);
  const timer = useRef<number | null>(null);
  // 붙잡아 둔 것을 지금 보내는 함수. 화면을 떠날 때 밖에서 부를 수 있게 담아 둔다.
  const flush = useRef<(() => void) | null>(null);
  const match = matchRoster(row.name, row.generation);

  const review = async (status: "approved" | "rejected") => {
    const { error } = await createClient()
      .from("profiles")
      .update({
        status,
        reviewed_by: reviewerId,
        reviewed_at: new Date().toISOString(),
        reject_note: status === "rejected" ? note.trim() || null : null,
      })
      .eq("id", row.id);
    return error;
  };

  const commit = async (status: "approved" | "rejected") => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    flush.current = null;
    setSaving(true);
    const error = await review(status);
    setSaving(false);
    setHeld(null);
    if (error) {
      onHold(row.id, false);
      // 예전에는 실패해도 아무 말이 없었다. 줄을 되살리고 이유를 적는다.
      setFailed(
        `${status === "approved" ? "승인" : "거절"}하지 못했습니다. 다시 눌러 주세요. (${error.message})`,
      );
      return;
    }
    // 남은 사람 수에서 빼 둔 것은 풀지 않는다. 다시 받은 목록에서 이 줄이 대기가 아니게 되면 저절로 맞는다.
    setDone(status);
    onDone();
  };

  const decide = (status: "approved" | "rejected") => {
    setFailed("");
    setRejecting(false);
    setHeld(status);
    onHold(row.id, true);
    flush.current = () => void commit(status);
    timer.current = window.setTimeout(() => void commit(status), UNDO_MS);
  };

  const undo = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    flush.current = null;
    setHeld(null);
    onHold(row.id, false);
  };

  /*
     붙잡아 둔 채로 화면을 떠나면 그 자리에서 보낸다. 다른 탭으로 옮기거나 창을
     가리는 것은 "되돌리지 않겠다" 로 읽는다. 누른 승인이 조용히 사라지면 안 된다.
  */
  useEffect(() => {
    const now = () => flush.current?.();
    const onHide = () => {
      if (document.visibilityState === "hidden") now();
    };
    window.addEventListener("pagehide", now);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", now);
      document.removeEventListener("visibilitychange", onHide);
      now();
    };
  }, []);

  // 이미 처리된 줄(방금 확정했거나, 다른 운영진이나 명단 등록이 먼저 처리한 것).
  const settled = row.status !== "pending";
  const shown = held ?? done ?? (settled ? (row.status as "approved" | "rejected") : null);

  return (
    <S.Row>
      <S.Who $dim={!!shown}>
        <strong>
          {row.generation}기 {row.name}
        </strong>
        <p>
          {row.department} · {row.email}
        </p>
        <S.Match $tone={match.tone}>
          {match.ok && <CheckIcon size={14} weight="bold" />}
          {match.text}
        </S.Match>
      </S.Who>

      {shown ? (
        <S.Verdict role="status">
          <span>
            {shown === "approved" && <CheckIcon size={15} weight="bold" />}
            {shown === "approved" ? "승인했습니다" : "거절했습니다"}
          </span>
          {held && !saving && (
            <U.Small type="button" onClick={undo}>
              <ArrowCounterClockwise size={15} weight="bold" />
              되돌리기
            </U.Small>
          )}
          {saving && <span data-quiet>저장 중…</span>}
        </S.Verdict>
      ) : (
        !rejecting && (
          <S.Decide>
            <S.Approve type="button" onClick={() => decide("approved")}>
              승인
            </S.Approve>
            <S.Reject type="button" onClick={() => setRejecting(true)}>
              거절
            </S.Reject>
          </S.Decide>
        )
      )}

      {failed && (
        <U.Notice $bad role="alert" style={{ gridColumn: "1 / -1" }}>
          {failed}
        </U.Notice>
      )}

      {/* 거절은 두 번에 걸쳐 한다. 사유를 적는 칸이 곧 "정말입니까" 다. */}
      {rejecting && !shown && (
        <S.Expand
          as="form"
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            decide("rejected");
          }}
          onKeyDown={(e: React.KeyboardEvent) => {
            if (e.key === "Escape") setRejecting(false);
          }}
        >
          <U.Field>
            <span>거절 사유</span>
            <U.Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="본인에게 보입니다. 비워 두어도 됩니다"
              maxLength={100}
              autoFocus
            />
            <small>무엇을 고쳐 다시 내면 되는지 적어 주면 본인이 바로 고칠 수 있습니다.</small>
          </U.Field>
          <U.Actions $end>
            <U.Small type="button" style={{ background: "var(--sheet)" }} onClick={() => setRejecting(false)}>
              취소
            </U.Small>
            <U.Small type="submit" $danger style={{ background: "var(--sheet)" }}>
              거절 확정
            </U.Small>
          </U.Actions>
        </S.Expand>
      )}
    </S.Row>
  );
}

/* ─── 학회원 목록 ─────────────────────────────────────────────────────── */

/**
 * 승인된 학회원. 한 사람의 직책이나 권한을 고치러 오는 곳이라 "그 사람을 찾는
 * 것" 이 먼저다. 예전에는 가입한 순서로 늘어선 목록을 눈으로 훑어야 했다.
 * 찾는 칸을 두고, 기수가 높은 순서로 세운다(받아 온 줄을 화면에서 거른다).
 */
function MemberList({
  rows,
  meId,
  isOwner,
  onDone,
}: {
  rows: Profile[];
  meId: string;
  isOwner: boolean;
  onDone: () => void;
}) {
  const [q, setQ] = useState("");
  const enter = useEnter(rows.length > 0);

  const sorted = useMemo(
    () =>
      rows.slice().sort((a, b) => {
        // 기수가 없는 계정(공용 계정)은 맨 뒤로.
        const ga = a.generation ?? -1;
        const gb = b.generation ?? -1;
        if (ga !== gb) return gb - ga;
        return (a.name ?? "").localeCompare(b.name ?? "", "ko");
      }),
    [rows],
  );

  const key = q.trim().toLowerCase();
  const found = key
    ? sorted.filter((r) =>
        [
          r.name,
          r.email,
          r.department,
          r.title,
          r.generation ? `${r.generation}기` : "",
          r.role === "admin" || r.is_owner ? "운영진" : "",
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(key)),
      )
    : sorted;

  if (rows.length === 0) return <S.Empty>아직 승인된 학회원이 없습니다.</S.Empty>;

  return (
    <>
      <S.Find>
        <U.Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="이름, 기수, 학과, 메일로 찾기"
          aria-label="학회원 찾기"
          autoComplete="off"
          enterKeyHint="search"
        />
        {key && <span role="status">{found.length}명</span>}
      </S.Find>

      {found.length === 0 ? (
        <S.Empty>찾는 사람이 없습니다. 아직 승인 전이라면 승인 대기에 있습니다.</S.Empty>
      ) : (
        <S.Rows {...enter} style={{ borderTop: "1px solid var(--line)" }}>
          {found.map((r) => (
            <MemberRow
              key={r.id}
              row={r}
              isSelf={r.id === meId}
              viewerIsOwner={isOwner}
              onDone={onDone}
            />
          ))}
        </S.Rows>
      )}
    </>
  );
}

/* ─── 학회원 행 ───────────────────────────────────────────────────────── */

function MemberRow({
  row,
  isSelf,
  viewerIsOwner,
  onDone,
}: {
  row: Profile;
  isSelf: boolean;
  viewerIsOwner: boolean;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [savedAt, setSavedAt] = useState("");

  const [name, setName] = useState(row.name ?? "");
  const [department, setDepartment] = useState(row.department ?? "");
  const [generation, setGeneration] = useState(
    row.generation ? String(row.generation) : "",
  );
  const [title, setTitle] = useState(row.title ?? "");
  const [staffGen, setStaffGen] = useState(
    row.staff_generation ? String(row.staff_generation) : "",
  );
  // 목록에 없는 직책을 가진 사람은 열자마자 직접 입력 상태여야 한다.
  const [custom, setCustom] = useState(
    !!row.title && !TITLE_PRESETS.includes(row.title as never),
  );
  const [isAdminRole, setIsAdminRole] = useState(row.role === "admin");
  const [handing, setHanding] = useState(false);
  const [askHand, setAskHand] = useState(false);

  /*
   * 필드를 한 줄에 늘어놓으면 좁은 화면에서 서로를 밀어낸다. 평소에는 요약만
   * 보이고, 고칠 때만 펼친다. 목록을 훑는 일이 고치는 일보다 훨씬 잦다.
   */
  const save = async () => {
    setBusy(true);
    setMsg("");

    const { error } = await createClient()
      .from("profiles")
      .update({
        name: name.trim(),
        department: department.trim() || null,
        generation: generation ? Number(generation) : null,
        title: title.trim() || null,
        // 직책이 없으면 그 기수도 의미가 없다.
        staff_generation: title.trim() && staffGen ? Number(staffGen) : null,
        // 관리자 계정의 권한은 이 화면에서 바꾸지 않는다. 이전으로만 움직인다.
        role: row.is_owner ? row.role : isAdminRole ? "admin" : "member",
      })
      .eq("id", row.id);

    if (error) setMsg("저장하지 못했습니다.");
    else {
      setOpen(false);
      // 접힌 뒤에도 저장했다는 말이 그 줄에 남는다. 목록이 다시 그려져도 같은 줄이다.
      setSavedAt(
        new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }),
      );
      onDone();
    }
    setBusy(false);
  };

  const tags = memberTags(row);

  return (
    <S.Row $beside>
      <S.Who>
        <strong>
          {row.name || "이름 없음"}
          {/* 기수와 직책은 이 사람이 누구인지의 일부라 이름 옆에 둔다. */}
          {tags.filter((t) => t !== row.name).length > 0 && (
            <small>{tags.filter((t) => t !== row.name).join(" · ")}</small>
          )}
        </strong>
        <p>
          {row.department ? `${row.department} · ` : ""}
          {row.email}
          {!row.is_owner && row.role === "admin" ? " · 운영 화면에 들어올 수 있음" : ""}
        </p>
      </S.Who>

      {!open ? (
        <S.RowActions>
          {savedAt && (
            <U.Said key={savedAt} role="status">
              저장되었습니다 · {savedAt}
            </U.Said>
          )}
          <U.Small type="button" onClick={() => setOpen(true)}>
            수정
          </U.Small>
        </S.RowActions>
      ) : (
        <S.Expand>
          <S.EditGrid>
            <U.Field>
              <span>이름</span>
              <U.Input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
            </U.Field>
            <U.Field>
              <span>기수</span>
              <U.Input
                value={generation}
                onChange={(e) => setGeneration(e.target.value.replace(/\D/g, "").slice(0, 2))}
                inputMode="numeric"
                placeholder="14"
              />
            </U.Field>
            <U.Field>
              <span>학과</span>
              <U.Input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                maxLength={30}
              />
            </U.Field>

            <S.Wide>
              <U.FieldBox>
                <span id={`title-${row.id}`}>직책</span>
                <S.Segs role="radiogroup" aria-labelledby={`title-${row.id}`}>
                  <S.Seg
                    type="button"
                    role="radio"
                    aria-checked={!custom && !title}
                    $on={!custom && !title}
                    onClick={() => {
                      setCustom(false);
                      setTitle("");
                    }}
                  >
                    학회원
                  </S.Seg>
                  {TITLE_PRESETS.map((t) => (
                    <S.Seg
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={!custom && title === t}
                      $on={!custom && title === t}
                      onClick={() => {
                        setCustom(false);
                        setTitle(t);
                      }}
                    >
                      {t}
                    </S.Seg>
                  ))}
                  <S.Seg
                    type="button"
                    role="radio"
                    aria-checked={custom}
                    $on={custom}
                    onClick={() => {
                      setCustom(true);
                      if (TITLE_PRESETS.includes(title as never)) setTitle("");
                    }}
                  >
                    직접 입력
                  </S.Seg>
                </S.Segs>
                {custom && (
                  <U.Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="개발팀장, 학술부 등"
                    aria-label="직책"
                    maxLength={20}
                    autoFocus
                  />
                )}
              </U.FieldBox>
            </S.Wide>

            <U.Field>
              <span>직책 기수</span>
              <U.Input
                value={staffGen}
                onChange={(e) => setStaffGen(e.target.value.replace(/\D/g, "").slice(0, 2))}
                inputMode="numeric"
                placeholder={generation || "15"}
                disabled={!title.trim()}
              />
              <small>입회 기수와 다를 때만 적으면 됩니다.</small>
            </U.Field>
          </S.EditGrid>

          {/*
            직책과 별개다. 직책은 학회 안에서 무엇으로 불리는가이고, 이것은
            이 화면에 들어올 수 있는가다. 대표라도 이 칸을 켜지 않으면 못 들어오고,
            NEXT 공용 계정처럼 직책 없이 권한만 가진 경우도 있다.

            DB 의 값은 그대로 'admin' 이다. 화면에서 부르는 이름만 바꿨다 —
            열거형을 고치면 정책과 함수까지 모두 따라가야 하는데 얻는 것이 없다.
          */}
          {row.is_owner ? (
            <U.Notice style={{ background: "var(--sheet)" }}>
              학회 공용 관리자 계정입니다. 운영진이 하는 모든 일을 할 수 있고, 권한은 아래
              이전으로만 옮길 수 있습니다.
            </U.Notice>
          ) : (
            <Check checked={isAdminRole} onChange={setIsAdminRole} disabled={isSelf}>
              운영진 권한
              <small>
                {isSelf
                  ? "본인 권한은 스스로 내릴 수 없습니다."
                  : "승인·명단·통계 화면에 들어올 수 있습니다."}
              </small>
            </Check>
          )}

          <Confirm
            open={askHand}
            tone="danger"
            title={`관리자 권한을 ${row.name || row.email} 에게 넘깁니다`}
            detail="넘긴 뒤에는 본인이 되돌릴 수 없습니다. 받은 쪽에서 다시 넘겨야 합니다."
            confirmLabel="넘기기"
            busy={handing}
            onConfirm={async () => {
              setHanding(true);
              const err = await transferOwnership(row.id);
              if (err) setMsg(err);
              else onDone();
              setHanding(false);
              setAskHand(false);
            }}
            onCancel={() => setAskHand(false)}
          />

          {msg && (
            <U.Notice $bad role="alert" style={{ background: "var(--sheet)" }}>
              {msg}
            </U.Notice>
          )}

          <U.Actions style={{ justifyContent: "space-between" }}>
            {/*
              이전은 관리자만, 그리고 자기 자신이 아닌 승인된 계정에만 보인다.
              되돌리려면 받은 쪽에서 다시 넘겨줘야 하므로 한 번 묻는다.
            */}
            <span>
              {viewerIsOwner && !row.is_owner && row.status === "approved" && (
                <U.Small
                  type="button"
                  $danger
                  style={{ background: "var(--sheet)" }}
                  disabled={handing || busy}
                  onClick={() => setAskHand(true)}
                >
                  {handing ? "넘기는 중" : "관리자 권한 넘기기"}
                </U.Small>
              )}
            </span>
            <span style={{ display: "flex", gap: 6 }}>
              <U.Small type="button" style={{ background: "var(--sheet)" }} onClick={() => setOpen(false)}>
                취소
              </U.Small>
              <U.Small type="button" $ink disabled={busy} onClick={save}>
                {busy ? "저장 중" : "저장"}
              </U.Small>
            </span>
          </U.Actions>
        </S.Expand>
      )}
    </S.Row>
  );
}

/* ─── 통계 ────────────────────────────────────────────────────────────── */

type Stats = {
  days: number;
  funnel: {
    visitors: number;
    join_page: number;
    download: number;
    apply: number;
  };
  pages: { path: string; views: number; visitors: number }[];
  tabs: { path: string; tab: string; views: number; visitors: number }[];
  sources: { source: string; visits: number }[];
  daily: { day: string; visitors: number }[];
  internal_visitors: number;
};

const RANGES = [
  { days: 1, label: "오늘" },
  { days: 7, label: "7일" },
  { days: 30, label: "30일" },
  { days: 90, label: "90일" },
];

/** 홈 방문에서 지원까지 어디서 사람이 빠지는지가 이 화면의 전부다. */
function funnelSteps(f: Stats["funnel"]) {
  return [
    { label: "사이트 방문", value: f.visitors },
    { label: "JOIN US 열람", value: f.join_page },
    { label: "지원서 다운로드", value: f.download },
    { label: "지원하기", value: f.apply },
  ];
}

function Stats() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Stats | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    setFailed(null);
    createClient()
      .rpc("admin_stats", { p_days: days })
      .then(({ data: d, error }) => {
        if (!alive) return;
        // 실패 이유를 그대로 보여준다. "확인해 주세요" 만으로는 무엇을
        // 확인해야 하는지 알 수 없어 한참을 헤맸다.
        if (error) setFailed(error.message);
        else setData(d as Stats);
      });
    return () => {
      alive = false;
    };
  }, [days]);

  const steps = data ? funnelSteps(data.funnel) : [];
  const top = steps[0]?.value ?? 0;
  const pageMax = Math.max(1, ...(data?.pages ?? []).map((p) => p.views));
  const tabMax = Math.max(1, ...(data?.tabs ?? []).map((t) => t.views));
  const srcMax = Math.max(1, ...(data?.sources ?? []).map((s) => s.visits));

  return (
    <>
      {/* 지나간 합계보다 먼저. 홍보 직후에 알고 싶은 것은 지금이다. */}
      <LiveNow />

      <S.StatBar>
        {RANGES.map((r) => (
          <S.Chip
            key={r.days}
            type="button"
            $on={days === r.days}
            onClick={() => setDays(r.days)}
          >
            {r.days === 1 ? r.label : `최근 ${r.label}`}
          </S.Chip>
        ))}
      </S.StatBar>

      {failed ? (
        <S.Empty>통계를 불러오지 못했습니다. {failed}</S.Empty>
      ) : !data ? (
        <StatsSkeleton />
      ) : steps[0].value === 0 ? (
        <S.Empty>이 기간에 쌓인 기록이 없습니다.</S.Empty>
      ) : (
        <>
          <S.Funnel>
            {steps.map((s, i) => {
              const prev = i === 0 ? null : steps[i - 1];
              const rate =
                prev && prev.value > 0
                  ? Math.round((s.value / prev.value) * 100)
                  : null;
              return (
                <S.FunnelStep
                  key={s.label}
                  $ratio={top > 0 ? s.value / top : 0}
                  $last={i === steps.length - 1}
                >
                  <div>
                    <span className="label">{s.label}</span>
                    <span className="count">
                      {s.value.toLocaleString()}
                      <small>명</small>
                    </span>
                  </div>
                  <div className="track">
                    <span className="fill" />
                  </div>
                  {rate !== null && (
                    <S.FunnelDrop>
                      앞 단계에서 <b>{rate}%</b> 이어짐
                      {prev && (
                        <> · {(prev.value - s.value).toLocaleString()}명 이탈</>
                      )}
                    </S.FunnelDrop>
                  )}
                </S.FunnelStep>
              );
            })}
          </S.Funnel>

          <S.StatBlock style={{ marginBottom: "clamp(2.4rem, 4vw, 3.6rem)" }}>
            <h2>일별 방문자</h2>
            <DailyChart rows={data.daily ?? []} days={data.days} />
            {/*
              빼놓고 말하지 않으면 "왜 이것밖에 안 되지" 를 묻게 된다.
              얼마를 뺐는지 같이 적는다.
            */}
            {data.internal_visitors > 0 && (
              <S.Notice style={{ marginTop: "0.8rem" }}>
                학회원·운영진 {data.internal_visitors}명의 방문은 빼고 셌습니다.
              </S.Notice>
            )}
          </S.StatBlock>

          <S.StatGrid>
            <S.StatBlock>
              <h2>페이지</h2>
              {data.pages.length === 0 ? (
                <S.Empty>기록 없음</S.Empty>
              ) : (
                <S.StatRows>
                  {data.pages.map((p) => (
                    <S.StatRow key={p.path} $ratio={p.views / pageMax}>
                      <span>{p.path}</span>
                      <strong>
                        {p.views.toLocaleString()}
                        <em>{p.visitors.toLocaleString()}명</em>
                      </strong>
                    </S.StatRow>
                  ))}
                </S.StatRows>
              )}
            </S.StatBlock>

            <S.StatBlock>
              <h2>탭</h2>
              {data.tabs.length === 0 ? (
                <S.Empty>기록 없음</S.Empty>
              ) : (
                <S.StatRows>
                  {data.tabs.map((t) => (
                    <S.StatRow
                      key={`${t.path}-${t.tab}`}
                      $ratio={t.views / tabMax}
                    >
                      <span>
                        {t.path.replace("/", "")} · {t.tab}
                      </span>
                      <strong>
                        {t.views.toLocaleString()}
                        <em>{t.visitors.toLocaleString()}명</em>
                      </strong>
                    </S.StatRow>
                  ))}
                </S.StatRows>
              )}
            </S.StatBlock>

            <S.StatBlock>
              <h2>유입 경로</h2>
              {data.sources.length === 0 ? (
                <S.Empty>기록 없음</S.Empty>
              ) : (
                <S.StatRows>
                  {data.sources.map((s) => (
                    <S.StatRow key={s.source} $ratio={s.visits / srcMax}>
                      <span>{s.source}</span>
                      <strong>
                        {s.visits.toLocaleString()}
                        <em>명</em>
                      </strong>
                    </S.StatRow>
                  ))}
                </S.StatRows>
              )}
            </S.StatBlock>
          </S.StatGrid>
        </>
      )}
    </>
  );
}

/* ─── 명단 등록 ───────────────────────────────────────────────────────── */

/**
 * 명단을 올려두면 그 메일로 가입한 사람은 승인 없이 통과한다.
 *
 * 형식을 강요하지 않는다. 엑셀에서 복사하면 탭, 손으로 적으면 쉼표로 나뉘고
 * 열 순서도 제각각이라, 붙여넣은 것을 그대로 받아 화면에서 해석한다. 저장 전에
 * 몇 줄이 읽혔고 몇 줄이 왜 빠졌는지 보여주는 편이 형식을 설명하는 것보다 빠르다.
 */
function RosterForm({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed: RosterParse = useMemo(() => parseRoster(text), [text]);

  const readFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ""));
    reader.readAsText(file);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || parsed.rows.length === 0) return;
    setBusy(true);
    setMsg("");

    const { error } = await createClient().rpc("upsert_roster", {
      p_rows: parsed.rows,
    });

    if (error) {
      setBad(true);
      setMsg("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } else {
      setBad(false);
      setMsg(
        `${parsed.rows.length}명 저장했습니다. 이미 가입해 대기 중이던 사람은 함께 승인됐습니다.`,
      );
      setText("");
      onSaved();
    }
    setBusy(false);
  };

  const empty = text.trim() === "";

  return (
    <U.Form onSubmit={save}>
      <S.RosterGrid>
        <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
          <U.Field>
            <span>명단 붙여넣기</span>
            <U.Textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (msg) setMsg("");
              }}
              placeholder={
                "hong@gmail.com, 14, 홍길동\n" +
                "kim@gmail.com, 13, 김철수, 부대표\n" +
                "lee@gmail.com, 14, 이영희, 대표, 15"
              }
              rows={10}
            />
            <small>
              엑셀에서 복사해 붙여넣어도 됩니다. 메일·기수·이름 순서는 상관없고, 네 번째 칸에
              직책을 적으면 함께 저장됩니다.
            </small>
          </U.Field>

          {/* 브라우저의 파일 칸은 숨기고 우리 버튼이 대신 연다. */}
          <C.FileRow>
            <U.Small type="button" onClick={() => fileRef.current?.click()}>
              <UploadSimple size={16} weight="bold" />
              파일에서 불러오기
            </U.Small>
            <span>CSV · TSV · TXT. 엑셀은 CSV 로 내보낸 뒤 올려 주세요.</span>
          </C.FileRow>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) readFile(f);
              e.target.value = "";
            }}
          />
        </div>

        {/*
           붙여넣은 것이 어떻게 읽혔는지. 넓은 화면에서는 칸 옆에 붙어 따라온다.
           비어 있을 때도 자리를 지킨다 - 결과가 어디에 뜨는지 미리 보여야 한다.
        */}
        <S.RosterSide>
          <S.Preview aria-live="polite">
            {empty ? (
              <>
                <strong>읽은 결과</strong>
                <ul>
                  <li>붙여넣거나 파일을 고르면 몇 명이 읽혔는지, 빠진 줄은 왜 빠졌는지 여기에 보입니다.</li>
                </ul>
              </>
            ) : (
              <>
                <strong>{parsed.rows.length}명 인식</strong>
                {parsed.rows.length > 0 && (
                  <ul>
                    {parsed.rows.slice(0, 5).map((r) => (
                      <li key={r.email}>
                        {r.generation}기 {r.name}
                        {r.title
                          ? r.staff_generation
                            ? ` · ${r.staff_generation}기 ${r.title}`
                            : ` · ${r.title}`
                          : ""}{" "}
                        · {r.email}
                      </li>
                    ))}
                    {parsed.rows.length > 5 && <li>외 {parsed.rows.length - 5}명</li>}
                  </ul>
                )}
                {parsed.skipped.length > 0 && (
                  <S.PreviewSkipped>
                    <strong>{parsed.skipped.length}줄 건너뜀</strong>
                    <ul>
                      {parsed.skipped.slice(0, 5).map((sk, i) => (
                        <li key={i}>
                          {sk.reason} · {sk.line}
                        </li>
                      ))}
                      {parsed.skipped.length > 5 && <li>외 {parsed.skipped.length - 5}줄</li>}
                    </ul>
                  </S.PreviewSkipped>
                )}
              </>
            )}
          </S.Preview>

          {msg && (
            <U.Notice $bad={bad} role="status">
              {msg}
            </U.Notice>
          )}

          <U.Go type="submit" disabled={busy || parsed.rows.length === 0} $block>
            {busy
              ? "저장 중"
              : parsed.rows.length > 0
                ? `${parsed.rows.length}명 명단에 등록`
                : "명단에 등록"}
          </U.Go>
        </S.RosterSide>
      </S.RosterGrid>
    </U.Form>
  );
}
