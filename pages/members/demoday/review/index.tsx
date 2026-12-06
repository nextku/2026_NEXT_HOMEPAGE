import { ArrowDown } from "@phosphor-icons/react/dist/csr/ArrowDown";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { GearSix } from "@phosphor-icons/react/dist/csr/GearSix";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";
import useSWR, { useSWRConfig } from "swr";

import PersonChip, { PersonNames } from "components/demoday/people/PersonChip";
import EvaluatorPicker from "components/demoday/review/EvaluatorPicker";
import PublishMode from "components/demoday/review/PublishMode";
import DemodayLayout from "components/demoday/Shell";
import TeamLogo, { hasLogo } from "components/demoday/teams/Logo";
import GrowText from "components/demoday/ui/GrowText";
import { CountUp, useReveal } from "components/demoday/ui/Motion";
import Select from "components/demoday/ui/Select";
import { useDemoday, useLink, useNow, useOverview } from "lib/demoday/context";
import { memberLine, selectionName, statusText, teamName } from "lib/demoday/labels";
import { assignedTo, fmtPenalty, fmtScore, penaltyOf, progressOf } from "lib/demoday/review";
import {
  currentRound,
  dotDate,
  koDate,
  koDateTime,
  phaseOf,
  remainText,
  submitWord,
  type RoundPhase,
} from "lib/demoday/time";
import type { Evaluation, Overview, Round, Team } from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import * as H from "styles/demoday/hub";
import * as S from "styles/demoday/review";
import { Line } from "styles/demoday/shell";

/**
 * 평가 목록.
 *
 * 운영진과 그 회차 평가자가 본다. 이 화면에 오는 사람의 일은 셋 가운데 하나다.
 *   평가자        맡은 글을 이어서 평가한다
 *   운영진        평가가 어디까지 됐는지 보고 공개한다
 *   운영진(준비)  회차의 평가자를 정한다
 *
 * 그래서 맨 위에는 "지금 어디까지 왔는가" 하나를 크게 두고 그 옆에 다음 행동
 * 하나를 둔다. 팀 줄은 그 아래의 할 일 목록이고, 공개에 필요한 것은 맨 아래의
 * 흰 면 한 장에 모았다.
 */
const PHASE_WORD: Record<RoundPhase, string> = {
  upcoming: "열리기 전",
  writing: "쓰는 중",
  review: "평가 중",
  published: "공개됨",
};

export default function ReviewIndex() {
  const router = useRouter();
  const now = useNow();
  const { data } = useOverview();

  if (!data) {
    return (
      <D.Page aria-busy="true">
        <Head>
          <title>평가 | NEXT</title>
        </Head>
        <D.Head style={{ paddingBottom: 0 }}>
          <D.Title>평가</D.Title>
        </D.Head>
        {/* 실제 화면과 같은 자리: 고르는 칸, 큰 숫자, 팀 줄. */}
        <S.HeadTools>
          <Line $w="148px" $h={38} />
        </S.HeadTools>
        <Line $w="96px" $h={15} />
        <Line $w="170px" $h={66} style={{ marginTop: 10 }} />
        <Line $w="300px" $h={8} style={{ marginTop: 18 }} />
        <div style={{ marginTop: 58 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Line key={i} $h={38} $w={`${96 - (i % 3) * 7}%`} style={{ marginTop: 28 }} />
          ))}
        </div>
      </D.Page>
    );
  }

  const rounds = data.rounds.slice().sort((a, b) => a.number - b.number);
  const { viewer } = data;
  const allowed = viewer.isAdmin || rounds.some((r) => r.evaluatorIds.includes(viewer.id));

  if (!allowed) {
    return (
      <D.Page>
        <Head>
          <title>평가 | NEXT</title>
        </Head>
        <D.Head>
          <D.Title>평가</D.Title>
        </D.Head>
        <D.Notice>운영진과 평가자만 보는 화면입니다.</D.Notice>
      </D.Page>
    );
  }

  const asked = Number(router.query.round);
  // 고르지 않았으면 평가할 것이 있는 회차부터. 밀린 것이 먼저다.
  const round =
    rounds.find((r) => r.number === asked) ??
    rounds.find((r) => phaseOf(r, rounds, now) === "review") ??
    currentRound(rounds, now) ??
    rounds[0];

  return <RoundView key={round.id} data={data} rounds={rounds} round={round} />;
}

ReviewIndex.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

const PUBLISH_ID = "publish";

function scrollToPublish() {
  const el = document.getElementById(PUBLISH_ID);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

function RoundView({ data, rounds, round }: { data: Overview; rounds: Round[]; round: Round }) {
  const now = useNow();
  const link = useLink();
  const router = useRouter();
  const { store } = useDemoday();
  const { viewer, teams, board } = data;

  const phase = phaseOf(round, rounds, now);
  const opened = phase === "review" || phase === "published";
  const isEvaluator = round.evaluatorIds.includes(viewer.id);
  const { data: evals } = useSWR(opened ? ["dd/evaluations", round.id] : null, () =>
    store.evaluations(round.id),
  );

  const sel = selectionName(round);
  const sent = board.filter((b) => b.roundId === round.id && b.status === "submitted").length;
  /* 트래커 목록과 같다: 로고를 올린 팀이 하나라도 있으면 모든 줄에 로고 칸을 둔다. */
  const logos = teams.some(hasLogo);
  // 평가자가 없으면 평가가 열리지 않는다. 운영진에게는 이것이 다른 무엇보다 먼저다.
  const needsSetup = viewer.isAdmin && round.evaluatorIds.length === 0 && phase !== "published";
  const canPublish = phase === "review" && (viewer.isAdmin || isEvaluator) && !needsSetup;

  return (
    <D.Page>
      <Head>
        <title>평가 | NEXT</title>
      </Head>
      <D.Head style={{ paddingBottom: 0 }}>
        <D.Title>평가</D.Title>
      </D.Head>

      {/*
        회차를 고르는 칸. 여섯 탭이 아니라 칸 하나다 - 평가하는 사람에게 회차는
        대개 하나(지금 평가 중인 것)뿐이고, 나머지는 가끔 들여다보는 기록이다.
      */}
      <S.HeadTools>
        <Select
          label="회차"
          value={String(round.number)}
          options={rounds.map((r) => ({
            value: String(r.number),
            label: `${r.number}회차`,
            hint: `${dotDate(r.dueAt)} · ${PHASE_WORD[phaseOf(r, rounds, now)]}`,
          }))}
          onChange={(v) =>
            void router.push(link(`/members/demoday/review?round=${v}`), undefined, { shallow: true })
          }
        />
        {viewer.isAdmin && (
          // 일정, 감점, 알림 같은 설정은 운영진만 쓰는 화면에 따로 모았다.
          <Link href={link("/members/demoday/manage")} passHref legacyBehavior>
            <D.MetaButton as="a">
              <GearSix size={17} />
              운영 설정
            </D.MetaButton>
          </Link>
        )}
      </S.HeadTools>

      <Band data={data} rounds={rounds} round={round} phase={phase} evals={evals} sent={sent} />

      {needsSetup && (
        <div style={{ marginBottom: 44 }}>
          <Evaluators data={data} round={round} phase={phase} evals={evals ?? []} startOpen />
        </div>
      )}

      <section aria-labelledby="h-teams">
        <S.ListHead id="h-teams">
          {round.number}회차{sel ? ` · ${sel}` : ""}
          <span>
            {teams.length}팀 중 {sent}팀 제출
          </span>
        </S.ListHead>
        <S.Rows>
          {teams.map((team) => (
            // 줄을 한 겹 감싼다. 올라오는 움직임과 누르는 반응이 같은 요소에 걸리면 뒤의 것이 듣지 않는다.
            <div key={team.id}>
              <TeamRow
                data={data}
                round={round}
                team={team}
                phase={phase}
                evals={evals}
                isEvaluator={isEvaluator}
                logos={logos}
              />
            </div>
          ))}
        </S.Rows>
      </section>

      {canPublish && <Publish data={data} round={round} evals={evals ?? []} />}

      {/* 평가가 열리기 전: 운영진이 미리 정해 두는 것들. 평가자가 아직 없으면 위에 이미 열려 있다. */}
      {phase !== "review" && phase !== "published" && !needsSetup && (
        <S.Block>
          <Evaluators data={data} round={round} phase={phase} evals={[]} />
          <PublishMode data={data} round={round} />
        </S.Block>
      )}

      {phase === "published" && (
        <S.Block>
          <Evaluators data={data} round={round} phase={phase} evals={evals ?? []} />
        </S.Block>
      )}

      <D.DockSpace />
    </D.Page>
  );
}

/* ─── 맨 위: 지금 어디까지 왔는가 ─────────────────────────────────────── */

type CellState = "todo" | "draft" | "done";

/**
 * 이 화면에서 가장 크게 보이는 것.
 *
 * 보는 사람과 회차의 단계에 따라 말이 달라진다. 평가자에게는 "내가 맡은 것 가운데
 * 몇 개" 이고 다음 글로 가는 단추가 옆에 선다. 평가하지 않는 운영진에게는 전체
 * 진행이고, 공개로 내려가는 길이 선다.
 */
function Band({
  data,
  rounds,
  round,
  phase,
  evals,
  sent,
}: {
  data: Overview;
  rounds: Round[];
  round: Round;
  phase: RoundPhase;
  evals: Evaluation[] | undefined;
  sent: number;
}) {
  const link = useLink();
  const now = useNow();
  const { viewer, teams, board } = data;
  const isEvaluator = round.evaluatorIds.includes(viewer.id);
  const list = evals ?? [];

  if (phase === "upcoming") {
    const prev = rounds.find((r) => r.number === round.number - 1);
    return (
      <S.Band>
        <div>
          <S.BandLabel>{round.number}회차</S.BandLabel>
          <S.BandWord>아직 열리지 않았습니다</S.BandWord>
          <S.BandNote>
            {prev
              ? `${prev.number}회차 마감(${koDateTime(prev.dueAt)}) 뒤에 열립니다. `
              : ""}
            이 회차의 마감은 {koDateTime(round.dueAt)}입니다.
          </S.BandNote>
        </div>
      </S.Band>
    );
  }

  if (phase === "writing") {
    return (
      <S.Band>
        <div>
          <S.BandLabel>{round.number}회차 · 쓰는 중</S.BandLabel>
          <S.BandCount>
            <CountUp value={sent} />
            <small>/ {teams.length}팀 제출</small>
          </S.BandCount>
          <S.BandNote>
            <strong>
              {koDateTime(round.dueAt)} 마감 · {remainText(round.dueAt, now)}
            </strong>
            . 마감 뒤에 평가가 열립니다.
          </S.BandNote>
        </div>
      </S.Band>
    );
  }

  if (phase === "published") {
    const done = list.filter((e) => e.status === "done").length;
    return (
      <S.Band>
        <div>
          <S.BandLabel>{round.number}회차</S.BandLabel>
          <S.BandWord>공개되었습니다</S.BandWord>
          <S.BandNote>
            {koDate(round.publishedAt as string)} 공개 · 낸 글 {sent}개
            {done > 0 ? ` · 평가 ${done}개` : ""}. 글과 평가는 더 고칠 수 없습니다.
          </S.BandNote>
        </div>
        <Link href={link(`/members/demoday/tracker?round=${round.number}`)} passHref legacyBehavior>
          <S.GoLink>
            결과 보기
            <ArrowRight size={17} weight="bold" />
          </S.GoLink>
        </Link>
      </S.Band>
    );
  }

  // 평가 중.
  if (round.evaluatorIds.length === 0) {
    return (
      <S.Band>
        <div>
          <S.BandLabel>{round.number}회차 · 평가 중</S.BandLabel>
          <S.BandWord>평가자가 없습니다</S.BandWord>
          <S.BandNote>
            마감이 지났고 낸 글이 {sent}개 있습니다.{" "}
            {viewer.isAdmin ? "아래에서 평가자를 정하면 평가가 열립니다." : "운영진이 평가자를 정하면 열립니다."}
          </S.BandNote>
        </div>
      </S.Band>
    );
  }

  if (isEvaluator) {
    const mine = assignedTo(viewer.id, round, teams, board);
    const cells = mine
      .map((b) => {
        const team = teams.find((t) => t.id === b.teamId) as Team;
        const ev = list.find((e) => e.reportId === b.id && e.evaluatorId === viewer.id);
        const state: CellState = ev?.status === "done" ? "done" : ev ? "draft" : "todo";
        return { team, state };
      })
      .sort((a, b) => a.team.number - b.team.number);
    const done = cells.filter((c) => c.state === "done").length;
    // 쓰다 만 것이 먼저다. 없으면 아직 열지 않은 것 가운데 첫 번째.
    const nextUp = cells.find((c) => c.state === "draft") ?? cells.find((c) => c.state === "todo");
    const started = cells.some((c) => c.state !== "todo");

    return (
      <S.Band>
        <div>
          <S.BandLabel>{round.number}회차 · 내 평가</S.BandLabel>
          <S.BandCount>
            <CountUp value={done} />
            <small>/ {cells.length}</small>
          </S.BandCount>
          <S.Meter $n={cells.length} aria-hidden>
            {cells.map((c) => (
              <i key={c.team.id} data-s={c.state} />
            ))}
          </S.Meter>
          <S.BandNote>
            {cells.length === 0
              ? "평가할 글이 없습니다. 낸 팀이 없거나 내 팀 글뿐입니다."
              : nextUp
                ? `마감 ${koDateTime(round.dueAt)}. 맡은 글을 모두 끝내면 공개할 수 있습니다.`
                : "맡은 평가를 모두 끝냈습니다. 공개 전까지는 고칠 수 있습니다."}
          </S.BandNote>
        </div>
        {nextUp ? (
          <Link
            href={link(`/members/demoday/review/${round.number}/${nextUp.team.number}`)}
            passHref
            legacyBehavior
          >
            <S.GoLink>
              {nextUp.state === "draft" ? "이어서 평가" : started ? "다음 글 평가" : "평가 시작"} ·{" "}
              {teamName(nextUp.team)}
              <ArrowRight size={17} weight="bold" />
            </S.GoLink>
          </Link>
        ) : cells.length > 0 ? (
          <S.Plain type="button" onClick={scrollToPublish}>
            공개 준비 보기
            <ArrowDown size={16} weight="bold" />
          </S.Plain>
        ) : null}
      </S.Band>
    );
  }

  // 평가하지 않는 운영진: 전체 진행.
  const all = round.evaluatorIds.flatMap((id) =>
    assignedTo(id, round, teams, board).map((b): CellState => {
      const ev = list.find((e) => e.reportId === b.id && e.evaluatorId === id);
      return ev?.status === "done" ? "done" : ev ? "draft" : "todo";
    }),
  );
  const done = all.filter((s) => s === "done").length;
  // 끝난 것이 앞에 모이게 놓는다. 누구의 칸인지는 아래 공개 면이 말한다.
  const sorted = [...all].sort((a, b) => rank(a) - rank(b));

  return (
    <S.Band>
      <div>
        <S.BandLabel>{round.number}회차 · 평가 진행</S.BandLabel>
        <S.BandCount>
          <CountUp value={done} />
          <small>/ {all.length}</small>
        </S.BandCount>
        <S.Meter $n={all.length} aria-hidden>
          {sorted.map((s, i) => (
            <i key={i} data-s={s} />
          ))}
        </S.Meter>
        <S.BandNote>
          평가자 {round.evaluatorIds.length}명이 낸 글 {sent}개를 봅니다.{" "}
          {all.length > 0 && done === all.length
            ? "모두 끝났습니다. 공개할 수 있습니다."
            : "모두 끝나면 공개합니다."}
        </S.BandNote>
      </div>
      <S.Plain type="button" onClick={scrollToPublish}>
        공개 준비 보기
        <ArrowDown size={16} weight="bold" />
      </S.Plain>
    </S.Band>
  );
}

const rank = (s: CellState) => (s === "done" ? 0 : s === "draft" ? 1 : 2);

/* ─── 평가자 ───────────────────────────────────────────────────────────── */

/**
 * 누가 평가하는가, 어디까지 했는가.
 *
 * 평가자의 이름은 처음부터 모두에게 보인다(트래커 목록에도 나온다). 누가 읽는지
 * 알고 쓰는 편이 글이 좋아진다. 바꾸는 것은 운영진만, 공개 전까지만.
 */
function Evaluators({
  data,
  round,
  phase,
  evals,
  startOpen = false,
}: {
  data: Overview;
  round: Round;
  phase: RoundPhase;
  evals: Evaluation[];
  /** 고르는 자리를 처음부터 열어 둔다. 평가자가 없는 회차에서 쓴다. */
  startOpen?: boolean;
}) {
  const { viewer, teams, board } = data;
  const [editing, setEditing] = useState(startOpen);
  const canEdit = viewer.isAdmin && phase !== "published";
  const count = round.evaluatorIds.length;

  const progress = round.evaluatorIds.map((id) => {
    const todo = assignedTo(id, round, teams, board);
    const cells = todo.map((b): CellState => {
      const ev = evals.find((e) => e.reportId === b.id && e.evaluatorId === id);
      return ev?.status === "done" ? "done" : ev ? "draft" : "todo";
    });
    return { id, cells, ...progressOf(id, round, teams, board, evals) };
  });
  // 남의 진행은 운영진만 안다(평가는 쓴 사람과 운영진만 읽는다).
  const withProgress = phase === "review";

  return (
    <>
      <S.PartHead>
        <span>
          평가자
          <small>{count === 0 ? "아직 정하지 않았습니다" : `${count}명`}</small>
        </span>
        {canEdit && !editing && (
          <S.TextButton type="button" onClick={() => setEditing(true)}>
            {count > 0 ? "바꾸기" : "정하기"}
          </S.TextButton>
        )}
      </S.PartHead>

      {editing ? (
        <EvaluatorPicker data={data} round={round} onClose={() => setEditing(false)} />
      ) : count === 0 ? (
        <S.Hint style={{ paddingTop: 14 }}>
          {viewer.isAdmin
            ? "평가자가 있어야 마감 뒤에 평가가 열립니다."
            : "운영진이 아직 평가자를 정하지 않았습니다."}
        </S.Hint>
      ) : withProgress ? (
        progress.map((p) => {
          const known = viewer.isAdmin || p.id === viewer.id;
          return (
            <S.Progress key={p.id}>
              <span>
                <b>
                  <PersonChip id={p.id} />
                </b>
                {p.id === viewer.id && <small>나</small>}
              </span>
              {known && p.total > 0 ? (
                <S.Meter $n={p.cells.length} $tight aria-hidden>
                  {[...p.cells]
                    .sort((a, b) => rank(a) - rank(b))
                    .map((s, i) => (
                      <i key={i} data-s={s} />
                    ))}
                </S.Meter>
              ) : (
                <div />
              )}
              <H.Status
                $kind={
                  !known ? "none" : p.total > 0 && p.done === p.total ? "done" : p.done > 0 ? "doing" : "none"
                }
              >
                {!known ? "" : p.total === 0 ? "평가할 글 없음" : `${p.total}개 중 ${p.done}개`}
              </H.Status>
            </S.Progress>
          );
        })
      ) : (
        <S.Line>
          <span>
            {/* 이름마다 프로필 카드가 달린다. 누가 평가하는지 알려면 그 사람이 누구인지도 알아야 한다. */}
            <b>
              <PersonNames ids={round.evaluatorIds} />
            </b>
          </span>
        </S.Line>
      )}
    </>
  );
}

/* ─── 팀 한 줄 ─────────────────────────────────────────────────────────── */

function TeamRow({
  data,
  round,
  team,
  phase,
  evals,
  isEvaluator,
  logos,
}: {
  data: Overview;
  round: Round;
  team: Team;
  phase: RoundPhase;
  evals: Evaluation[] | undefined;
  isEvaluator: boolean;
  /** 목록에 로고 칸을 두는가. 로고를 올린 팀이 하나라도 있으면 모든 줄이 둔다. */
  logos: boolean;
}) {
  const link = useLink();
  const { viewer, board, season } = data;
  const brief = board.find((b) => b.teamId === team.id && b.roundId === round.id);
  const mine = team.id === viewer.teamId;
  const submitted = brief?.status === "submitted";
  const opened = phase === "review" || phase === "published";
  const pen = penaltyOf(brief, season);

  // 이 글을 평가하는 사람: 그 회차 평가자 가운데 이 팀 사람이 아닌 이.
  const judges = round.evaluatorIds.filter((id) => !team.members.some((m) => m.profileId === id));
  const done = (evals ?? []).filter(
    (e) => e.reportId === brief?.id && e.status === "done" && judges.includes(e.evaluatorId),
  ).length;
  const my = (evals ?? []).find((e) => e.reportId === brief?.id && e.evaluatorId === viewer.id);

  let state: { kind: "done" | "doing" | "none"; text: string };
  if (!opened) {
    const st = statusText(brief, round);
    state = {
      kind: brief?.status === "submitted" ? "done" : st.strong ? "doing" : "none",
      text: st.text,
    };
  } else if (!submitted) {
    state = { kind: "none", text: "내지 않음" };
  } else if (mine) {
    state = { kind: "none", text: "내 팀" };
  } else if (phase === "published") {
    state = { kind: "none", text: `평가 ${done}개` };
  } else if (isEvaluator) {
    state =
      my?.status === "done"
        ? { kind: "done", text: "평가 완료" }
        : my
          ? { kind: "doing", text: "쓰는 중" }
          : { kind: "none", text: "아직" };
  } else {
    state = {
      kind: judges.length > 0 && done === judges.length ? "done" : done > 0 ? "doing" : "none",
      text: `평가 ${done}/${judges.length}`,
    };
  }

  const go = (opened && submitted && !mine) || mine;
  const body = (
    <>
      <H.TeamNo>{team.number}</H.TeamNo>
      {logos && (
        <H.TeamMark>
          <TeamLogo team={team} size={30} fallback={false} />
        </H.TeamMark>
      )}
      <S.TeamText>
        <span>
          {team.name && <b>{team.name}</b>}
          {memberLine(team)}
        </span>
        {opened && submitted && brief?.submittedAt && (
          <small>
            {submitWord(brief, round)} {dotDate(brief.submittedAt)}
            {(brief.lateEdits ?? 0) > 0 ? ` · 마감 뒤 ${brief.lateEdits}번 고침` : ""}
            {pen.total > 0 && <em> · 감점 {fmtPenalty(pen.total)}</em>}
            {pen.waived && pen.late + pen.edits > 0 ? " · 감점 뺌" : ""}
          </small>
        )}
      </S.TeamText>
      <H.Status data-end $kind={state.kind}>
        {state.text}
      </H.Status>
      {go && <ArrowRight data-go size={16} weight="bold" aria-hidden />}
    </>
  );

  // 평가 화면으로 가는 것은 낸 글뿐이다. 자기 팀 글은 트래커로 연다.
  if (opened && submitted && !mine) {
    return (
      <Link href={link(`/members/demoday/review/${round.number}/${team.number}`)} passHref legacyBehavior>
        <S.TeamLink $logo={logos}>{body}</S.TeamLink>
      </Link>
    );
  }
  if (mine) {
    return (
      <Link href={link(`/members/demoday/tracker/${round.number}/${team.number}`)} passHref legacyBehavior>
        <S.TeamLink $logo={logos}>{body}</S.TeamLink>
      </Link>
    );
  }
  return <S.TeamStill $logo={logos}>{body}</S.TeamStill>;
}

/* ─── 공개 ─────────────────────────────────────────────────────────────── */

/** "점수가 가장 높은 팀" 을 고른 상태. 서버가 집계해서 정한다. */
const AUTO = "auto";

/**
 * 공개.
 *
 * 공개하면 모든 팀의 글과 평가가 모든 학회원에게 열리고 되돌릴 수 없다. 그래서
 * 누르기 전에 봐야 하는 것을 한 면에 차례로 둔다: 누가 얼마나 끝냈나, 지금 점수
 * (선정 회차라면 어느 팀이 뽑히는가), 어떻게 공개되는가. 단추는 그 면의 끝에 있고,
 * 한 번 더 묻는 것도 같은 자리에서 한다.
 */
function Publish({ data, round, evals }: { data: Overview; round: Round; evals: Evaluation[] }) {
  const router = useRouter();
  const link = useLink();
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const { viewer, teams, board } = data;
  const reveal = useReveal<HTMLElement>();

  const { data: scores } = useSWR(["dd/scores", round.id], () => store.scores(round.id));
  const [picked, setPicked] = useState<string>(AUTO);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cancelRef = useRef<HTMLButtonElement>(null);

  const progress = round.evaluatorIds.map((id) => progressOf(id, round, teams, board, evals));
  const left = progress.reduce((n, p) => n + (p.total - p.done), 0);
  const complete = round.evaluatorIds.length > 0 && left === 0;
  const force = viewer.isAdmin && !complete;
  const allowed = viewer.isAdmin || complete;

  const byTeam = new Map((scores ?? []).map((s) => [s.teamId, s]));
  const sel = selectionName(round);
  const top = [...(scores ?? [])].sort((a, b) => b.score - a.score)[0];
  const topTeam = top ? teams.find((t) => t.id === top.teamId) : undefined;
  const pickedTeam = picked === AUTO ? topTeam : teams.find((t) => t.id === picked);

  // 한 번 더 물을 때는 초점을 "취소" 에 둔다. Enter 를 연달아 쳐서 공개되는 일이 없게.
  useEffect(() => {
    if (confirming) cancelRef.current?.focus({ preventScroll: true });
  }, [confirming]);

  const publish = async () => {
    setBusy(true);
    setError("");
    try {
      await store.publishRound(round.id, {
        selectedTeamId: round.isSelection && picked !== AUTO ? picked : null,
        note: round.isSelection ? note : undefined,
        force,
      });
      await mutate(() => true);
      // 공개된 결과가 펼쳐지는 화면으로 간다. 누른 것이 무엇이 되었는지 바로 본다.
      void router.push(link(`/members/demoday/tracker?round=${round.number}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "공개하지 못했습니다.");
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <S.Sheet id={PUBLISH_ID} aria-labelledby="h-publish" {...reveal.props}>
      <S.SheetHead>
        <h2 id="h-publish">{round.number}회차 공개</h2>
        <p>
          공개하면 {teams.length}팀의 글과 평가가 모든 학회원에게 열리고, 되돌릴 수 없습니다.
          아래 셋을 확인한 뒤에 공개합니다.
        </p>
      </S.SheetHead>

      <S.Part>
        <Evaluators data={data} round={round} phase="review" evals={evals} />
      </S.Part>

      {round.isSelection ? (
        <S.Part>
          <S.PartHead>
            <span>
              {sel}
              <small>
                한 팀을 뽑습니다 · {round.number - 1}~{round.number}회차 평균, 4점 만점
              </small>
            </span>
          </S.PartHead>
          <div role="radiogroup" aria-label="선정 팀">
            <S.PickRow
              type="button"
              role="radio"
              aria-checked={picked === AUTO}
              $on={picked === AUTO}
              onClick={() => {
                setPicked(AUTO);
                setConfirming(false);
              }}
            >
              <i />
              <span>
                <b>점수가 가장 높은 팀</b>
                <small>
                  {topTeam ? `지금은 ${teamName(topTeam)}` : "공개할 때 집계해서 정합니다"}
                </small>
              </span>
            </S.PickRow>
            {teams.map((team) => {
              const s = byTeam.get(team.id);
              return (
                <S.PickRow
                  key={team.id}
                  type="button"
                  role="radio"
                  aria-checked={picked === team.id}
                  $on={picked === team.id}
                  onClick={() => {
                    setPicked(team.id);
                    setConfirming(false);
                  }}
                >
                  <i />
                  <span>
                    <b>{teamName(team)}</b>
                    <small>{s ? `평가 ${s.evaluations}개` : memberLine(team)}</small>
                  </span>
                  <S.Num $dim={!s}>{s ? fmtScore(s.score) : "–"}</S.Num>
                </S.PickRow>
              );
            })}
          </div>
          <S.FieldLabel as="p">
            선정 이유 <span>결과와 함께 공개됩니다</span>
          </S.FieldLabel>
          <GrowText
            label="선정 이유"
            value={note}
            onChange={setNote}
            placeholder="왜 이 팀인지 한두 문장으로 적어 주세요."
            rows={2}
            maxLength={500}
          />
        </S.Part>
      ) : (
        <S.Part>
          <S.PartHead>
            <span>
              지금 점수
              <small>4점 만점 · 끝난 평가만 반영</small>
            </span>
          </S.PartHead>
          {teams.map((team) => {
            const s = byTeam.get(team.id);
            const own = team.id === viewer.teamId;
            return (
              <S.Line key={team.id}>
                <span>
                  <b>{teamName(team)}</b>
                  {s && <small>평가 {s.evaluations}개</small>}
                  {s && (s.penalty ?? 0) > 0 && <em>감점 {fmtPenalty(s.penalty as number)}</em>}
                  {!s && <small>{own ? "내 팀 점수는 공개 뒤에 보입니다" : "끝난 평가가 없습니다"}</small>}
                </span>
                <S.Num $dim={!s}>{s ? <CountUp value={s.score} digits={2} /> : "–"}</S.Num>
              </S.Line>
            );
          })}
        </S.Part>
      )}

      <S.Part>
        <PublishMode data={data} round={round} />
      </S.Part>

      {confirming ? (
        // key 가 바뀌어 다시 세워진다. 같은 자리에서 글과 단추가 옅은 데서 바뀐다.
        <S.SheetFoot key="confirm" role="alertdialog" aria-label="공개 확인">
          <p>
            <b>{round.number}회차를 공개할까요?</b>
            {teams.length}팀의 글과 평가가 모든 학회원에게 열립니다. 되돌릴 수 없고, 글과 평가도
            더는 고칠 수 없습니다.
            {round.isSelection &&
              ` ${sel}은 ${pickedTeam ? teamName(pickedTeam) : "점수가 가장 높은 팀"}입니다.`}
            {force && ` 끝나지 않은 평가 ${left}개는 반영되지 않습니다.`}
          </p>
          <div>
            <S.Plain ref={cancelRef} type="button" disabled={busy} onClick={() => setConfirming(false)}>
              취소
            </S.Plain>
            <S.Go type="button" disabled={busy} onClick={publish}>
              {busy ? "공개하는 중…" : "공개합니다"}
            </S.Go>
          </div>
        </S.SheetFoot>
      ) : (
        <S.SheetFoot key="ready">
          <p>
            {complete ? (
              <>
                <b>평가가 모두 끝났습니다</b>
                공개하면 결과 화면이 모든 학회원에게 열립니다.
              </>
            ) : viewer.isAdmin ? (
              <>
                <b>끝나지 않은 평가가 {left}개 있습니다</b>
                지금 공개하면 끝난 평가만 반영됩니다. 평가자가 마저 끝낸 뒤에 공개하는 편이 좋습니다.
              </>
            ) : (
              <>
                <b>아직 공개할 수 없습니다</b>
                평가자 모두가 맡은 평가를 끝내면 공개할 수 있습니다.
              </>
            )}
          </p>
          <div>
            {complete ? (
              <S.Go type="button" onClick={() => setConfirming(true)}>
                {round.number}회차 공개
              </S.Go>
            ) : (
              // 덜 끝난 채로 공개하는 길은 주황으로 두지 않는다. 권하는 길이 아니다.
              <S.Dark type="button" disabled={!allowed} onClick={() => setConfirming(true)}>
                {viewer.isAdmin ? "끝난 평가만으로 공개" : `${round.number}회차 공개`}
              </S.Dark>
            )}
          </div>
        </S.SheetFoot>
      )}
      {error && <S.Bad role="alert">{error}</S.Bad>}
    </S.Sheet>
  );
}
