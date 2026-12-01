import { ArrowDown } from "@phosphor-icons/react/dist/csr/ArrowDown";
import React from "react";
import useSWR from "swr";

import PersonChip from "components/demoday/people/PersonChip";
import { CountUp } from "components/demoday/ui/Motion";
import { useDemoday } from "lib/demoday/context";
import { fmtPenalty, fmtScore, penaltyOf, scoreOf } from "lib/demoday/review";
import {
  CRITERIA,
  SCORE_STEPS,
  type Evaluation,
  type Overview,
  type Person,
  type Round,
} from "lib/demoday/types";
import { Head as PlainHead } from "styles/demoday/comments";
import * as D from "styles/demoday/doc";
import * as S from "styles/demoday/review";
import { Line } from "styles/demoday/shell";

/**
 * 평가자가 남긴 것을 읽는 자리.
 *
 * 두 곳에서 쓴다. 채점 화면에서 다른 평가자의 평가를 볼 때, 그리고 공개된 뒤에
 * 트래커 아래에서 그 팀과 모든 학회원이 읽을 때.
 *
 * 기준마다 낱말로 적는다. 숫자는 평균 하나만 둔다 - 3 이 좋은 것인지는 사람마다
 * 다르게 읽지만 "충분" 은 한 가지로 읽힌다.
 */
const wordOf = (value: number | undefined) =>
  SCORE_STEPS.find((s) => s.value === value)?.label ?? "–";

const FEEDBACK_ID = "sec-feedback";

/**
 * 점수를 숫자로 보여줘도 되는 사람인가.
 *
 * 운영 설정의 "점수 공개" 를 끄면 팀별 점수는 운영진과 평가자만 본다. 평가 글은
 * 그대로 공개되므로 기준별 낱말은 남기고, 평균과 반영 점수 같은 숫자만 가린다.
 * 여기서 숫자를 그대로 두면 여섯 팀의 글을 차례로 열어 순위를 만들 수 있다.
 */
const seesNumbers = (data: Overview, round: Round) =>
  data.season.showRanking || data.viewer.isAdmin || round.evaluatorIds.includes(data.viewer.id);

export function EvaluationList({
  evaluations,
  people,
  numbers = true,
}: {
  evaluations: Evaluation[];
  people: Record<string, Person>;
  /** 평가마다 평균 점수를 숫자로 적는가. */
  numbers?: boolean;
}) {
  return (
    <>
      {evaluations.map((ev) => {
        const who = people[ev.evaluatorId];
        const score = scoreOf(ev.scores);
        return (
          <S.Voice key={ev.id}>
            <div>
              <span>
                <b>
                  <PersonChip id={ev.evaluatorId} name={who?.name} />
                </b>
                {who?.label && <small>{who.label}</small>}
              </span>
              {numbers && score !== null && <S.Num>{fmtScore(score)}</S.Num>}
            </div>
            {/* 말이 먼저다. 받는 팀이 다음 주에 쓸 수 있는 것은 말이다. */}
            {ev.comment.trim() ? (
              <p>{ev.comment}</p>
            ) : (
              <p className="none">피드백을 적지 않았습니다</p>
            )}
            <S.Marks>
              {CRITERIA.map((c) => (
                <div key={c.key}>
                  <dt>{c.label}</dt>
                  <dd>{wordOf(ev.scores[c.key])}</dd>
                </div>
              ))}
            </S.Marks>
          </S.Voice>
        );
      })}
    </>
  );
}

/** 이 글에 달린 끝난 평가. 요약과 "평가 읽기" 가 같은 것을 읽는다(SWR 이 한 번만 읽어 온다). */
function useDone(round: Round, reportId: string) {
  const { store } = useDemoday();
  const { data: evals } = useSWR(["dd/evaluations", round.id], () => store.evaluations(round.id));
  if (!evals) return undefined;
  return evals
    .filter((e) => e.reportId === reportId && e.status === "done")
    .sort((a, b) => (a.completedAt ?? "").localeCompare(b.completedAt ?? ""));
}

const meanOf = (list: Evaluation[]) => {
  const marks = list.map((e) => scoreOf(e.scores)).filter((v): v is number => v !== null);
  return marks.length > 0 ? marks.reduce((a, b) => a + b, 0) / marks.length : null;
};

/**
 * 머리 옆의 "평가 읽기".
 *
 * 공개된 뒤에 자기 팀 글을 여는 사람은 평가를 읽으러 온 것이다. 자기가 쓴 다섯
 * 항목을 다 내려가야 평가가 나오면 한 번 더 찾게 된다. 머리에 길을 하나 둔다.
 */
export function FeedbackJump({
  round,
  reportId,
  mine,
}: {
  round: Round;
  reportId: string;
  /** 내 팀 글인가. 그렇다면 이것이 이 화면의 주된 길이다. */
  mine: boolean;
}) {
  const list = useDone(round, reportId);
  if (!list || list.length === 0) return null;

  return (
    <S.Jump
      href={`#${FEEDBACK_ID}`}
      $strong={mine}
      onClick={(e) => {
        const el = document.getElementById(FEEDBACK_ID);
        if (!el) return;
        e.preventDefault();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({
          // 떠 있는 내비게이션에 가리지 않을 만큼 띄운다.
          top: el.getBoundingClientRect().top + window.scrollY - 110,
          behavior: reduce ? "auto" : "smooth",
        });
      }}
    >
      <ArrowDown size={15} weight="bold" />
      평가 읽기
      <em>{list.length}개</em>
    </S.Jump>
  );
}

/**
 * 공개된 글 아래에 붙는 평가.
 *
 * 공개 전에는 그리지 않는다(부르는 쪽이 가린다). 서버도 공개 전의 평가는 쓴
 * 사람과 운영진에게만 돌려준다.
 */
export default function Feedback({
  data,
  round,
  reportId,
}: {
  data: Overview;
  round: Round;
  reportId: string;
}) {
  const list = useDone(round, reportId);
  const numbers = seesNumbers(data, round);

  if (!list) {
    // 요약과 평가 한 장의 자리. 내용이 와도 아래의 댓글이 밀리지 않게 높이를 비슷하게 잡는다.
    return (
      <D.Section aria-busy="true">
        <PlainHead as="div">
          <Line $w="56px" $h={22} />
        </PlainHead>
        <D.Sheet>
          <Line $w="120px" $h={54} />
          <Line $w="64%" $h={14} style={{ marginTop: 26 }} />
          <Line $w="92%" $h={15} style={{ marginTop: 14 }} />
          <Line $w="72%" $h={15} style={{ marginTop: 12 }} />
        </D.Sheet>
      </D.Section>
    );
  }

  const brief = data.board.find((b) => b.id === reportId);
  const pen = penaltyOf(brief, data.season);
  const mean = meanOf(list);

  return (
    <D.Section aria-labelledby={FEEDBACK_ID}>
      {/* 번호가 없는 구역이다. 댓글과 같은 머리를 써서 좁은 화면에서 왼쪽 끝이 맞게 한다. */}
      <PlainHead id={FEEDBACK_ID}>평가</PlainHead>
      <D.Sheet>
        <S.Arrive>
          {list.length === 0 ? (
            <D.Empty>이 글에는 평가가 없습니다</D.Empty>
          ) : (
            <>
              <Summary list={list} mean={mean} penalty={pen.total} numbers={numbers} />
              <EvaluationList evaluations={list} people={data.people} numbers={numbers} />
            </>
          )}
        </S.Arrive>
      </D.Sheet>
    </D.Section>
  );
}

/**
 * 평가의 요약.
 *
 * 받는 팀이 먼저 알고 싶은 것은 둘이다: 몇 점인가, 네 기준 가운데 어디가 약했는가.
 * 처음에는 "평가자 3명 · 평균 3.75 · 감점 0.5 · 반영 3.25" 가 회색 한 줄로 적혀
 * 있어서, 이 구역에서 가장 중요한 숫자가 가장 작았다.
 */
function Summary({
  list,
  mean,
  penalty,
  numbers,
}: {
  list: Evaluation[];
  mean: number | null;
  penalty: number;
  numbers: boolean;
}) {
  const final = mean === null ? null : Math.max(mean - penalty, 0);

  const rows = CRITERIA.map((c) => {
    const vals = list.map((e) => e.scores[c.key]).filter((v): v is number => typeof v === "number");
    const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    return { ...c, avg };
  });

  return (
    <S.Summary>
      <S.SummaryScore>
        <p>{numbers ? (penalty > 0 ? "반영 점수" : "평균 점수") : "평가"}</p>
        {numbers && final !== null ? (
          <strong>
            <CountUp value={final} digits={2} />
            <small>/ 4</small>
          </strong>
        ) : (
          <strong className="word">{list.length}개</strong>
        )}
        <p>
          {numbers ? (
            <>
              평가자 {list.length}명의 평균
              {mean !== null && penalty > 0 && (
                <>
                  <br />
                  평균 {fmtScore(mean)} · <em>감점 −{fmtPenalty(penalty)}</em>
                </>
              )}
            </>
          ) : (
            "점수는 운영진과 평가자만 봅니다. 기준별 결과와 피드백은 그대로 읽을 수 있습니다."
          )}
        </p>
      </S.SummaryScore>

      <S.Bars aria-label="기준별 평균">
        {rows.map((r, i) => (
          <div key={r.key}>
            <dt>{r.label}</dt>
            {/*
              칸은 셋이다(부족 · 충분 · 뛰어남). "없음" 은 한 칸도 차지 않는다 -
              아무것도 없다는 평가에 칸 하나가 차 있으면 그림이 거짓말을 한다.
            */}
            <S.Bar aria-hidden style={{ "--i": i } as React.CSSProperties}>
              {[1, 2, 3].map((k) => (
                <i
                  key={k}
                  style={
                    {
                      "--fill": `${Math.round(Math.min(Math.max((r.avg ?? 1) - k, 0), 1) * 100)}%`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </S.Bar>
            <dd>{r.avg === null ? "–" : wordOf(Math.round(r.avg))}</dd>
          </div>
        ))}
      </S.Bars>
    </S.Summary>
  );
}
