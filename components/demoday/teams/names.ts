import type { Team } from "lib/demoday/types";

/**
 * "한서윤 팀장 · 임도현 · 송예린". 팀장을 앞에 세운다.
 *
 * 팀 목록은 한 줄에 팀원을 모두 적는다. 누가 팀장인지는 이름 뒤의 말로 알린다 -
 * 굵기나 색으로만 가르면 무엇을 뜻하는지 알 수 없다.
 */
export function memberNames(team: Pick<Team, "members">) {
  const lead = team.members.filter((m) => m.isLead);
  const rest = team.members.filter((m) => !m.isLead);
  return [...lead.map((m) => `${m.name} 팀장`), ...rest.map((m) => m.name)].join(" · ");
}
