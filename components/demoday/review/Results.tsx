import Link from "next/link";
import React, { useEffect, useState } from "react";
import useSWR from "swr";

import { PersonNames } from "components/demoday/people/PersonChip";
import Stamp from "components/demoday/Stamp";
import { CountUp } from "components/demoday/ui/Motion";
import { useDemoday, useLink } from "lib/demoday/context";
import { memberLine, selectionName, teamName } from "lib/demoday/labels";
import { fmtPenalty, fmtScore, penaltyOf } from "lib/demoday/review";
import { dotDate, koDate, submitWord } from "lib/demoday/time";
import type { Overview, Round } from "lib/demoday/types";
import * as H from "styles/demoday/hub";
import * as S from "styles/demoday/review";

/**
 * 공개된 회차의 결과.
 *
 * 트래커 목록에서 공개된 회차를 고르면 이것이 나온다. 위에는 주황 색면에 그 회차의
 * 소식 하나(선정 팀, 또는 평가가 공개되었다는 것)를 크게 적고, 아래에는 여섯 팀이
 * 한 줄씩 놓인다. 줄을 누르면 그 팀의 글과 평가로 간다.
 *
 * 색면은 처음 볼 때 한 번만 펼쳐진다. 같은 사람이 다시 열 때마다 움직이면 소식이
 * 아니라 방해가 된다.
 */
export default function Results({ data, round }: { data: Overview; round: Round }) {
  const link = useLink();
  const { store } = useDemoday();
  const { teams, board, people, season, viewer } = data;

  // 점수는 서버가 보여줘도 되는 사람에게만 돌려준다. 안 오면 순서 없이 팀 번호대로 놓는다.
  const { data: scores } = useSWR(["dd/scores", round.id], () => store.scores(round.id));
  const { data: evals } = useSWR(["dd/evaluations", round.id], () => store.evaluations(round.id));

  const play = useFirstLook(`dd-seen-result:${round.id}:${round.publishedAt}`);
  // 도장은 색면이 다 펼쳐진 뒤에 찍힌다.
  const [stamped, setStamped] = useState(!play);
  useEffect(() => {
    if (!play) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setStamped(true), reduce ? 0 : 1050);
    return () => window.clearTimeout(timer);
  }, [play]);

  const picked = teams.find((t) => t.id === round.selectedTeamId);
  const sel = selectionName(round);
  const published = round.publishedAt as string;
  const sent = board.filter((b) => b.roundId === round.id && b.status === "submitted").length;
  const judges = round.evaluatorIds.map((id) => people[id]?.name).filter(Boolean);

  const byTeam = new Map((scores ?? []).map((s) => [s.teamId, s]));
  const rows = teams.slice().sort((a, b) => {
    const sa = byTeam.get(a.id)?.score;
    const sb = byTeam.get(b.id)?.score;
    if (sa === undefined && sb === undefined) return a.number - b.number;
    if (sa === undefined) return 1;
    if (sb === undefined) return -1;
    return sb - sa || a.number - b.number;
  });

  return (
    <>
      <S.ResultField $play={play} aria-label={`${round.number}회차 결과`}>
        <S.ResultLead $stamp={!!picked}>
          {round.number}회차 결과 · {koDate(published)} 공개
        </S.ResultLead>
        <S.ResultTitle
          $n={Math.max(
            ...(picked ? [sel ?? "", teamName(picked)] : [`${round.number}회차`, "평가 공개"]).map(
              (line) => Array.from(line).length,
            ),
          )}
        >
          {picked ? (
            <>
              {sel}
              <br />
              {teamName(picked)}
            </>
          ) : (
            <>
              {round.number}회차
              <br />
              평가 공개
            </>
          )}
        </S.ResultTitle>
        {picked && round.selectionNote && <S.ResultNote>{round.selectionNote}</S.ResultNote>}
        <S.ResultFacts>
          {judges.length > 0 && (
            <div>
              <dt>평가</dt>
              <dd>
                <PersonNames ids={round.evaluatorIds} />
              </dd>
            </div>
          )}
          <div>
            <dt>낸 팀</dt>
            <dd>
              {teams.length}팀 중 {sent}팀
            </dd>
          </div>
          {picked && (
            <div>
              <dt>본 회차</dt>
              <dd>
                {round.number - 1}~{round.number}회차
              </dd>
            </div>
          )}
        </S.ResultFacts>
        {picked && stamped && (
          <S.ResultStamp>
            <Stamp label="선정" date={dotDate(published)} size={104} play={play} />
          </S.ResultStamp>
        )}
      </S.ResultField>

      <div style={{ marginTop: 26 }}>
        {rows.map((team, i) => {
          const brief = board.find((b) => b.teamId === team.id && b.roundId === round.id);
          const submitted = brief?.status === "submitted";
          const s = byTeam.get(team.id);
          const pen = penaltyOf(brief, season);
          const count = (evals ?? []).filter((e) => e.reportId === brief?.id && e.status === "done").length;
          return (
            <Link
              key={team.id}
              href={link(`/members/demoday/tracker/${round.number}/${team.number}`)}
              passHref
              legacyBehavior
            >
              <S.RankRow $play={play} $i={i}>
                <H.TeamNo>{team.number}</H.TeamNo>
                <S.TeamText>
                  <span>
                    {team.name && <b>{team.name}</b>}
                    {memberLine(team)}
                    {team.id === viewer.teamId ? " · 내 팀" : ""}
                  </span>
                  <small>
                    {submitted && brief?.submittedAt
                      ? `${submitWord(brief, round)} ${dotDate(brief.submittedAt)}`
                      : "내지 않음"}
                    {submitted && count > 0 ? ` · 평가 ${count}개` : ""}
                    {(brief?.lateEdits ?? 0) > 0 ? ` · 마감 뒤 ${brief?.lateEdits}번 고침` : ""}
                    {pen.total > 0 && <em> · 감점 {fmtPenalty(pen.total)}</em>}
                    {team.id === round.selectedTeamId && <em> · {sel}</em>}
                  </small>
                </S.TeamText>
                {s ? (
                  <S.Num aria-label={fmtScore(s.score)}>
                    {/* 줄이 올라온 뒤에 세기 시작한다. 줄보다 먼저 세면 다 센 숫자만 보인다. */}
                    <Score value={s.score} delay={play ? 820 + i * 60 : 0} />
                  </S.Num>
                ) : (
                  <H.Status $kind="none">{submitted ? "글과 평가" : ""}</H.Status>
                )}
              </S.RankRow>
            </Link>
          );
        })}
      </div>
      {scores && scores.length > 0 && (
        <S.Hint>
          점수는 4점 만점이고 {round.isSelection ? `${round.number - 1}~${round.number}회차의 ` : ""}
          평가 평균에서 감점을 뺀 값입니다. 줄을 누르면 그 팀의 글과 평가가 열립니다.
        </S.Hint>
      )}
    </>
  );
}

/** 점수. 올라가며 멈춘다. 처음 공개를 볼 때는 줄이 올라온 뒤에 센다. */
function Score({ value, delay }: { value: number; delay: number }) {
  const [go, setGo] = useState(delay === 0);
  useEffect(() => {
    if (delay === 0) return;
    const timer = window.setTimeout(() => setGo(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);
  return go ? <CountUp value={value} digits={2} /> : <>{(0).toFixed(2)}</>;
}

/**
 * 이 브라우저에서 처음 보는가.
 *
 * 읽는 것과 적는 것을 나눈다. 개발 모드의 React 는 처음 값을 두 번 계산하는데,
 * 계산하면서 바로 적으면 두 번째에는 "이미 봤다" 가 되어 움직임이 사라진다.
 */
function useFirstLook(key: string) {
  const [first] = useState(() => {
    try {
      return !window.localStorage.getItem(key);
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!first) return;
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // 저장소를 못 쓰는 브라우저에서는 매번 처음처럼 보인다. 그 정도는 괜찮다.
    }
  }, [first, key]);
  return first;
}
