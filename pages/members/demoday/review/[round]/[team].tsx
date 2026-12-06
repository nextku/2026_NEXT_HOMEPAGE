import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { ClockCounterClockwise } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";
import { LockSimple } from "@phosphor-icons/react/dist/csr/LockSimple";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import useSWR, { useSWRConfig } from "swr";

import { HistoryPanel, HistoryView, useHistoryState } from "components/demoday/editor/History";
import Reader from "components/demoday/editor/Reader";
import { EvaluationList } from "components/demoday/review/Feedback";
import ScoreForm, { ScoreSkeleton } from "components/demoday/review/ScoreForm";
import DemodayLayout from "components/demoday/Shell";
import { useDemoday, useLink, useNow, useOverview } from "lib/demoday/context";
import { memberLine, teamName } from "lib/demoday/labels";
import { fmtPenalty, penaltyOf } from "lib/demoday/review";
import { isAutoSubmit, koDateTime, phaseOf, submitWord } from "lib/demoday/time";
import {
  CRITERIA,
  type Evaluation,
  type Overview,
  type Round,
  type Team,
} from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import * as S from "styles/demoday/review";
import { Line } from "styles/demoday/shell";

/**
 * 한 팀의 글을 읽고 평가하는 화면.
 *
 * 평가자는 한 회차에 다섯 장쯤을 이어서 본다. 그래서 이 화면은 "한 장" 이 아니라
 * "다섯 장 가운데 한 장" 으로 짰다: 어디까지 왔는지가 늘 보이고, 끝내면 다음 장이
 * 그 자리에 서고, 목록으로 돌아가지 않고도 다른 장으로 건너간다.
 *
 * 넓은 화면에서는 글이 왼쪽, 채점이 오른쪽에 붙어 따라온다. 읽던 자리에서 눈만
 * 옮겨 고를 수 있어야 한다. 좁은 화면에서는 글 아래에 채점이 이어지고, 아래
 * 막대가 그리로 데려간다.
 */
export default function ReviewPage() {
  const router = useRouter();
  const link = useLink();
  const { data } = useOverview();

  const round = data?.rounds.find((r) => r.number === Number(router.query.round));
  const team = data?.teams.find((t) => t.number === Number(router.query.team));
  const back = link(`/members/demoday/review${round ? `?round=${round.number}` : ""}`);

  if (!data || !round || !team) {
    return (
      <S.Split aria-busy={!data}>
        <Head>
          <title>평가 | NEXT</title>
        </Head>
        <div>
          <Link href={back} passHref legacyBehavior>
            <D.Back>
              <ArrowLeft size={16} weight="bold" />
              평가
            </D.Back>
          </Link>
          <D.Head>
            <D.Title>{data ? "없는 글입니다" : "평가"}</D.Title>
          </D.Head>
          {data ? <D.Notice>회차나 팀 번호가 맞지 않습니다.</D.Notice> : <Skeleton />}
        </div>
        {/* 채점 칸의 자리. 자료가 오면 같은 자리에 같은 크기로 선다. */}
        {!data && (
          <S.Side aria-hidden>
            <S.Panel>
              <Line $w="64px" $h={26} />
              <Line $w="210px" $h={36} style={{ marginTop: 16 }} />
              <ScoreSkeleton />
            </S.Panel>
          </S.Side>
        )}
      </S.Split>
    );
  }

  const allowed = data.viewer.isAdmin || round.evaluatorIds.includes(data.viewer.id);
  if (!allowed) {
    return (
      <D.Page>
        <Head>
          <title>평가 | NEXT</title>
        </Head>
        <D.Head>
          <D.Title>평가</D.Title>
        </D.Head>
        <D.Notice>이 회차의 평가자와 운영진만 보는 화면입니다.</D.Notice>
      </D.Page>
    );
  }

  return <Loaded key={`${round.id}:${team.id}`} data={data} round={round} team={team} back={back} />;
}

ReviewPage.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

type StepState = "todo" | "draft" | "done";

function Loaded({
  data,
  round,
  team,
  back,
}: {
  data: Overview;
  round: Round;
  team: Team;
  back: string;
}) {
  const now = useNow();
  const link = useLink();
  const router = useRouter();
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const { viewer, teams, board, rounds, season, people } = data;

  const phase = phaseOf(round, rounds, now);
  const brief = board.find((b) => b.teamId === team.id && b.roundId === round.id);
  const submitted = brief?.status === "submitted";
  const own = team.id === viewer.teamId;
  const isEvaluator = round.evaluatorIds.includes(viewer.id);
  const pen = penaltyOf(brief, season);
  const lateEdits = brief?.lateEdits ?? 0;

  const { data: report } = useSWR(["dd/report", team.id, round.id], () =>
    store.report(team.id, round.id),
  );
  const evalKey = ["dd/evaluations", round.id];
  const { data: evals } = useSWR(evalKey, () => store.evaluations(round.id));
  /*
     버전 기록. 넓은 화면에서는 목록이 채점 칸의 자리에 들어서고(채점 칸은 숨겨
     두었다가 닫히면 돌아온다), 고른 버전이 글의 자리에 들어온다.
  */
  const history = useHistoryState();
  const [notice, setNotice] = useState("");

  /*
     채점 칸이 화면에 들어와 있으면 아래 막대를 치운다. 막대는 글을 읽는 동안
     채점 칸으로 데려가는 것이 일인데, 도착한 뒤에도 떠 있으면 고르는 칸을 가린다.
  */
  const sideRef = useRef<HTMLElement>(null);
  const [atPanel, setAtPanel] = useState(false);
  useEffect(() => {
    const el = sideRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setAtPanel(entry.isIntersecting), {
      // 화면 아래 30% 에 걸친 정도로는 "도착" 으로 치지 않는다.
      rootMargin: "0px 0px -30% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const canScore = isEvaluator && !own && submitted && phase === "review";
  const my = evals?.find((e) => e.reportId === brief?.id && e.evaluatorId === viewer.id);
  const others = (evals ?? []).filter(
    (e) => e.reportId === brief?.id && e.status === "done" && (!canScore || e.evaluatorId !== viewer.id),
  );
  // 내 평가를 끝내기 전에는 남의 평가를 보여주지 않는다. 먼저 보면 판단이 끌려간다.
  const showOthers = !canScore || my?.status === "done";

  // 평가할 글들. 내지 않은 팀과 내 팀은 건너뛴다.
  const order = teams.filter(
    (t) =>
      t.id !== viewer.teamId &&
      board.find((b) => b.teamId === t.id && b.roundId === round.id)?.status === "submitted",
  );
  const at = order.findIndex((t) => t.id === team.id);
  const prev = at > 0 ? order[at - 1] : null;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : null;
  const to = useCallback(
    (t: Team) => link(`/members/demoday/review/${round.number}/${t.number}`),
    [link, round.number],
  );

  /*
     칸마다의 상태. 평가자에게는 "내가 끝냈는가" 이고, 평가하지 않는 운영진에게는
     "평가자들이 끝냈는가" 다. 같은 칸이 보는 사람의 일을 말해야 한다.
  */
  const stateOf = (t: Team): StepState => {
    const b = board.find((x) => x.teamId === t.id && x.roundId === round.id);
    const forThis = (evals ?? []).filter((e) => e.reportId === b?.id);
    if (isEvaluator) {
      const mine = forThis.find((e) => e.evaluatorId === viewer.id);
      return mine?.status === "done" ? "done" : mine ? "draft" : "todo";
    }
    const judges = round.evaluatorIds.filter((id) => !t.members.some((m) => m.profileId === id));
    const done = forThis.filter((e) => e.status === "done" && judges.includes(e.evaluatorId)).length;
    return judges.length > 0 && done >= judges.length ? "done" : done > 0 ? "draft" : "todo";
  };
  const states = order.map(stateOf);
  const doneCount = states.filter((s) => s === "done").length;

  // 끝내지 않은 다음 글. 지금 글 뒤에서부터 찾고, 없으면 앞으로 돌아와 찾는다.
  const todoNext = (() => {
    if (!isEvaluator || at < 0) return null;
    for (let i = 1; i < order.length; i += 1) {
      const j = (at + i) % order.length;
      if (states[j] !== "done") return order[j];
    }
    return null;
  })();

  /*
     ← → 로 앞뒤 글. 글상자와 고르는 칸 안에서는 그 칸의 일이므로 건드리지 않는다
     (고르는 칸은 화살표로 값을 옮긴다). 버전 기록이 열려 있을 때도 쉰다.
  */
  const prevHref = prev ? to(prev) : null;
  const nextHref = next ? to(next) : null;
  const historyOpen = history.open;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (historyOpen) return;
      const el = e.target as HTMLElement | null;
      if (
        el?.closest(
          'input, textarea, select, [contenteditable="true"], [role="radiogroup"], [role="listbox"], [role="dialog"]',
        )
      ) {
        return;
      }
      const href = e.key === "ArrowLeft" ? prevHref : nextHref;
      if (!href) return;
      e.preventDefault();
      void router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, prevHref, nextHref, historyOpen]);

  const onSaved = useCallback(
    (saved: Evaluation) => {
      void mutate(
        ["dd/evaluations", round.id],
        (list: Evaluation[] | undefined) => [
          ...(list ?? []).filter((e) => e.id !== saved.id),
          saved,
        ],
        { revalidate: false },
      );
      // 끝낸 평가는 점수와 자동 공개에 닿는다. 그쪽은 다시 읽는다.
      if (saved.status === "done") {
        void mutate(["dd/scores", round.id]);
        void mutate("dd/overview");
      }
    },
    [mutate, round.id],
  );

  // 감점을 빼거나 되돌리는 중. 눌렀다는 것이 그 자리에서 보여야 한다.
  const [waiving, setWaiving] = useState(false);
  const waive = async () => {
    if (!brief || waiving) return;
    setNotice("");
    setWaiving(true);
    try {
      await store.waivePenalty(brief.id, !pen.waived);
      await mutate("dd/overview");
      void mutate(["dd/scores", round.id]);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "감점을 바꾸지 못했습니다.");
    } finally {
      setWaiving(false);
    }
  };

  const picked = CRITERIA.filter((c) => typeof my?.scores[c.key] === "number").length;

  const why = !submitted
    ? "내지 않은 글입니다. 평가할 것이 없습니다."
    : own
      ? "내 팀 글입니다. 자기 팀은 평가하지 않습니다."
      : phase === "published"
        ? "공개된 회차입니다. 평가는 더 고칠 수 없습니다."
        : phase !== "review"
          ? "마감 뒤에 평가가 열립니다."
          : "이 회차의 평가자가 아닙니다. 평가자가 끝낸 평가를 볼 수 있습니다.";

  const steps =
    order.length > 0 ? (
      <S.Steps aria-label={`${round.number}회차에서 평가할 글`}>
        {order.map((t, i) => (
          <Link key={t.id} href={to(t)} passHref legacyBehavior>
            <a
              data-s={states[i]}
              aria-current={t.id === team.id ? "page" : undefined}
              aria-label={`${teamName(t)}, ${
                states[i] === "done" ? "끝냄" : states[i] === "draft" ? "쓰는 중" : "아직"
              }`}
            >
              {t.number}
            </a>
          </Link>
        ))}
        <span>
          {order.length}개 중 {doneCount}개 {isEvaluator ? "끝냄" : "평가 끝남"}
        </span>
      </S.Steps>
    ) : null;

  return (
    <S.Split>
      <Head>
        <title>{`${teamName(team)} 평가 | NEXT`}</title>
      </Head>

      <div>
        <Link href={back} passHref legacyBehavior>
          <D.Back>
            <ArrowLeft size={16} weight="bold" />
            {round.number}회차 평가
          </D.Back>
        </Link>
        {/* 좁은 화면에서는 채점 칸이 글 아래에 있다. 거기까지 가기 전에도 어디쯤인지 보여야 한다. */}
        {steps && <S.StepsTop>{steps}</S.StepsTop>}
        <D.Head>
          <D.Kicker>
            {teamName(team)}
            {team.name ? ` · ${memberLine(team)}` : ""}
          </D.Kicker>
          <D.Title>{round.number}회차 위클리 트래커</D.Title>
          <D.Meta>
            {submitted && brief?.submittedAt ? (
              <>
                <strong>
                  {isAutoSubmit(brief, round)
                    ? "마감 때 자동 제출"
                    : `${submitWord(brief, round)} ${koDateTime(brief.submittedAt)}`}
                </strong>
                {" · "}마감 {koDateTime(round.dueAt)}
              </>
            ) : (
              <strong>내지 않았습니다</strong>
            )}
          </D.Meta>
          {/*
            평가자도 운영진도 이 글을 고치지 못한다. 채점 칸이 옆에 붙어 있어 글까지
            고칠 수 있는 화면처럼 보일 수 있으므로 글자로 못박아 둔다.
          */}
          {submitted && (
            <S.ReadOnly>
              <LockSimple size={14} weight="bold" aria-hidden />
              <span>
                <b>읽기 전용입니다.</b> 글은 {own ? "팀에서만" : `${teamName(team)}만`} 고칠 수
                있습니다.
                {phase !== "published" && " 마감 뒤에 고친 것은 버전 기록에 남습니다."}
              </span>
            </S.ReadOnly>
          )}
          {report && (
            <D.MetaActions>
              <D.MetaButton
                ref={history.buttonRef}
                type="button"
                aria-expanded={history.open}
                onClick={() => (history.open ? history.close() : history.show())}
              >
                <ClockCounterClockwise size={17} />
                버전 기록
                {lateEdits > 0 && <em>마감 뒤 {lateEdits}번 고침</em>}
              </D.MetaButton>
              {own && (
                <Link
                  href={link(`/members/demoday/tracker/${round.number}/${team.number}`)}
                  passHref
                  legacyBehavior
                >
                  <D.MetaButton as="a">트래커에서 열기</D.MetaButton>
                </Link>
              )}
            </D.MetaActions>
          )}
        </D.Head>

        {report && history.viewing && (
          <HistoryView state={history} reportId={report.id} people={people} />
        )}

        <div hidden={!!report && history.viewing}>
          {report === undefined ? (
            <Skeleton />
          ) : report === null ? (
            <D.Notice>{submitted ? "이 글을 읽을 권한이 없습니다." : "내지 않은 글입니다."}</D.Notice>
          ) : (
            <S.Arrive>
              <Reader content={report.content} />
            </S.Arrive>
          )}
        </div>
      </div>

      {/*
        버전 목록. 넓은 화면에서는 채점 칸이 서던 자리에 선다. 좁은 화면에서는
        글 위로 뜨므로 어디에 두든 같다.
      */}
      {report && (
        <HistoryPanel
          slot
          state={history}
          reportId={report.id}
          round={round}
          season={season}
          people={people}
          mine={own}
        />
      )}

      {/*
        채점 칸은 걷어내지 않고 숨긴다. 쓰던 점수와 피드백이 그 안에 있다.
        좁은 화면에서는 글 아래에 그대로 둔다 - 거기서는 목록과 자리가 겹치지 않는다.
      */}
      <SideHold $away={history.open && !!report}>
        <S.Side id="score" aria-label="평가" ref={sideRef}>
          <S.Panel>
            <S.PanelHead>
              <h2>평가</h2>
              <S.Pager>
                {prev ? (
                  <Link href={to(prev)} passHref legacyBehavior>
                    <a aria-label={`앞 글: ${teamName(prev)}`}>
                      <CaretLeft size={17} weight="bold" />
                    </a>
                  </Link>
                ) : (
                  <span aria-hidden>
                    <CaretLeft size={17} weight="bold" />
                  </span>
                )}
                {next ? (
                  <Link href={to(next)} passHref legacyBehavior>
                    <a aria-label={`다음 글: ${teamName(next)}`}>
                      <CaretRight size={17} weight="bold" />
                    </a>
                  </Link>
                ) : (
                  <span aria-hidden>
                    <CaretRight size={17} weight="bold" />
                  </span>
                )}
              </S.Pager>
            </S.PanelHead>
            {steps}

            {submitted && (pen.late > 0 || pen.edits > 0) && (
              <S.Late>
                {pen.late > 0 && (
                  <li>
                    <span>지각 제출</span>
                    <b>{pen.waived ? <s>−{fmtPenalty(pen.late)}</s> : `−${fmtPenalty(pen.late)}`}</b>
                  </li>
                )}
                {pen.edits > 0 && (
                  <li>
                    <span>
                      마감 뒤 {lateEdits}번 고침 ·{" "}
                      {/* 마감 뒤에 고친 것 가운데 가장 최근 것을 바로 연다. */}
                      <button type="button" onClick={() => history.show({ late: true })}>
                        무엇을 고쳤나
                      </button>
                    </span>
                    <b>{pen.waived ? <s>−{fmtPenalty(pen.edits)}</s> : `−${fmtPenalty(pen.edits)}`}</b>
                  </li>
                )}
                <li>
                  <span>
                    {pen.waived
                      ? "운영진이 감점을 뺐습니다"
                      : "점수에서 자동으로 빠집니다. 채점은 글만 보고 해 주세요"}
                  </span>
                  {viewer.isAdmin && phase === "review" && (
                    <button type="button" disabled={waiving} onClick={waive}>
                      {waiving ? "바꾸는 중…" : pen.waived ? "되돌리기" : "감점 빼기"}
                    </button>
                  )}
                </li>
              </S.Late>
            )}
            {notice && <S.Bad role="alert">{notice}</S.Bad>}

            {canScore ? (
              evals && report ? (
                <S.Arrive>
                  <ScoreForm
                    key={report.id}
                    reportId={report.id}
                    initial={my}
                    onSaved={onSaved}
                    next={todoNext ? { href: to(todoNext), label: teamName(todoNext) } : null}
                    listHref={back}
                  />
                </S.Arrive>
              ) : (
                <ScoreSkeleton />
              )
            ) : (
              <S.Hint style={{ paddingTop: 16, paddingBottom: 0 }}>{why}</S.Hint>
            )}
          </S.Panel>

          {showOthers && others.length > 0 && (
            <S.Voices>
              <S.BlockHead>
                {canScore ? "다른 평가자" : "끝난 평가"} <span>{others.length}개</span>
              </S.BlockHead>
              <S.Arrive>
                <EvaluationList evaluations={others} people={people} />
              </S.Arrive>
            </S.Voices>
          )}
          {canScore && !showOthers && (
            <S.Hint style={{ paddingTop: 16 }}>
              다른 평가자의 평가는 내 평가를 끝낸 뒤에 보입니다.
            </S.Hint>
          )}
        </S.Side>
      </SideHold>

      {canScore && !atPanel && (
        <Jump>
          <D.Dock role="region" aria-label="평가로 가기">
            <D.DockText>
              <b>{teamName(team)}</b>
              {at + 1} / {order.length} ·{" "}
              {my?.status === "done" ? "평가를 끝냈습니다" : `네 기준 중 ${picked}개`}
            </D.DockText>
            {/* 끝낸 글에서는 막대가 다음 글로 데려간다. 채점 칸까지 내려갔다 올 필요가 없다. */}
            {my?.status === "done" && todoNext ? (
              <Link href={to(todoNext)} passHref legacyBehavior>
                <D.Primary as="a">다음 글</D.Primary>
              </Link>
            ) : (
              <D.Primary
                as="a"
                href="#score"
                onClick={(e: React.MouseEvent) => {
                  e.preventDefault();
                  document.getElementById("score")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {my?.status === "done" ? "평가 보기" : "평가 쓰기"}
              </D.Primary>
            )}
          </D.Dock>
        </Jump>
      )}
    </S.Split>
  );
}

/*
 * 채점 칸을 감싼다. 평소에는 없는 것처럼 군다(display: contents - 채점 칸이 그대로
 * 격자의 둘째 칸이 되고 붙어 따라오는 것도 그대로다). 버전 목록이 그 자리에 설
 * 때만, 나란히 놓이는 폭에서 채점 칸을 숨긴다.
 */
const SideHold = styled.div<{ $away: boolean }>`
  display: contents;

  @media (min-width: 1180px) {
    display: ${(p) => (p.$away ? "none" : "contents")};
  }
`;

/* 글 아래에 채점이 이어지는 폭에서만 보인다. 나란히 놓이면 필요 없다. */
const Jump = styled(D.DockWrap)`
  @media (min-width: 1180px) {
    display: none;
  }
`;

function Skeleton() {
  return (
    <div aria-busy="true">
      {[0, 1, 2].map((i) => (
        <D.Section key={i}>
          <Line $w="210px" $h={20} />
          <D.Sheet style={{ marginTop: 20 }}>
            <Line $w="94%" $h={15} />
            <Line $w="78%" $h={15} style={{ marginTop: 13 }} />
            <Line $w="52%" $h={15} style={{ marginTop: 13 }} />
          </D.Sheet>
        </D.Section>
      ))}
    </div>
  );
}
