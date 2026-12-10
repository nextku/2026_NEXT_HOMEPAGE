import type { ReportBrief, Round, Team } from "./types";
import { dotDate, submitWord } from "./time";

/** 팀을 부르는 말. 이름을 아직 안 정한 팀은 번호로 부른다. */
export function teamName(team: Pick<Team, "name" | "number">) {
  return team.name?.trim() || `팀 ${team.number}`;
}

/** "한서윤 · 임도현 · 송예린" */
export function memberLine(team: Pick<Team, "members">) {
  return team.members.map((m) => m.name).join(" · ");
}

/** 회차 이름. 선정이 있는 회차는 몇 차 선정인지 함께 말한다. */
export function roundName(round: Pick<Round, "number" | "isSelection">) {
  return `${round.number}회차`;
}

export function selectionName(round: Pick<Round, "number" | "isSelection">) {
  return round.isSelection ? `${Math.ceil(round.number / 2)}차 선정` : null;
}

/**
 * 상금이 있는 회차인가.
 *
 * 15기는 2회차와 4회차(1차 · 2차 선정)에 상금이 예정되어 있다(대표가 정함,
 * 2026-12-10). 금액은 정해 주지 않아 화면에 적지 않는다. 회차가 바뀌면 여기만
 * 고친다 - 화면은 전부 이 함수에 묻는다(docs/demoday/DESIGN.md 5-1).
 */
const PRIZE_ROUNDS = [2, 4];
export function hasPrize(round: Pick<Round, "number" | "isSelection">) {
  return round.isSelection && PRIZE_ROUNDS.includes(round.number);
}

/**
 * 목록에서 팀의 이번 회차 상태를 한마디로.
 *
 * 남의 팀이 얼마나 썼는지는 말하지 않는다. 낸 것, 쓰는 중인 것, 아직 없는 것
 * 세 가지면 서로 자극이 되기에 충분하고, 그 이상은 엿보기가 된다.
 */
export function statusText(brief: ReportBrief | undefined, round: Round) {
  if (!brief || (!brief.started && brief.status === "draft")) {
    return { text: "아직 없음", strong: false };
  }
  if (brief.status === "submitted" && brief.submittedAt) {
    return {
      text: `${submitWord(brief, round)} ${dotDate(brief.submittedAt)}`,
      strong: true,
    };
  }
  return { text: "작성 중", strong: true };
}
