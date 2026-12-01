import {
  CRITERIA,
  type Evaluation,
  type ReportBrief,
  type Round,
  type Scores,
  type Season,
  type Team,
} from "./types";

/**
 * 평가 화면들이 함께 쓰는 셈.
 *
 * 점수의 최종 집계는 DB 가 한다(demoday_window_scores). 여기 있는 것은 화면이
 * "몇 개 남았나", "이 글은 얼마가 빠지나" 를 말하기 위한 것이다. 같은 규칙을
 * 화면마다 따로 적으면 한 곳만 고쳐져 서로 다른 숫자를 말하게 된다.
 */

/** 네 기준을 모두 골랐는가. 다 골라야 평가를 끝낼 수 있다. */
export const isScored = (scores: Scores) =>
  CRITERIA.every((c) => typeof scores[c.key] === "number");

/** 한 평가의 점수: 고른 기준들의 평균. 하나도 안 골랐으면 null. */
export function scoreOf(scores: Scores): number | null {
  const vals = CRITERIA.map((c) => scores[c.key]).filter((v): v is number => typeof v === "number");
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** 3.25 · 3.5 · 4 가 아니라 늘 두 자리. 세로로 놓였을 때 자릿수가 맞아야 읽힌다. */
export const fmtScore = (n: number) => n.toFixed(2);

/** 빠지는 점수는 한 자리면 충분하다(0.5). */
export const fmtPenalty = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const isOnTeam = (team: Team | undefined, profileId: string) =>
  !!team?.members.some((m) => m.profileId === profileId);

/**
 * 이 평가자가 이 회차에서 평가할 글: 낸 글 가운데 자기 팀이 아닌 것.
 * 내지 않은 팀은 평가할 것이 없으므로 세지 않는다.
 */
export function assignedTo(
  evaluatorId: string,
  round: Round,
  teams: Team[],
  board: ReportBrief[],
): ReportBrief[] {
  return board.filter(
    (b) =>
      b.roundId === round.id &&
      b.status === "submitted" &&
      !isOnTeam(teams.find((t) => t.id === b.teamId), evaluatorId),
  );
}

/** 평가자 한 사람이 몇 개 중 몇 개를 끝냈는가. */
export function progressOf(
  evaluatorId: string,
  round: Round,
  teams: Team[],
  board: ReportBrief[],
  evaluations: Evaluation[],
) {
  const todo = assignedTo(evaluatorId, round, teams, board);
  const done = todo.filter((b) =>
    evaluations.some(
      (e) => e.reportId === b.id && e.evaluatorId === evaluatorId && e.status === "done",
    ),
  ).length;
  return { done, total: todo.length };
}

/**
 * 글 하나에 자동으로 빠지는 점수.
 *
 * 지각 제출과 마감 뒤 수정은 각각 한 번씩만 빠진다(몇 번을 고쳐도 한 번).
 * 운영진이 사정을 보고 빼 주면 0 이다.
 */
export function penaltyOf(brief: ReportBrief | undefined, season: Season) {
  const late = brief?.lateSubmit ? season.latePenalty : 0;
  const edits = (brief?.lateEdits ?? 0) > 0 ? season.lateEditPenalty : 0;
  const waived = !!brief?.penaltyWaived;
  return { late, edits, waived, total: waived ? 0 : late + edits };
}
