import React from "react";

import { CountUp } from "components/demoday/ui/Motion";
import { dotDate } from "lib/demoday/time";
import type { Deliverable, Submission, Team } from "lib/demoday/types";
import * as S from "styles/demoday/submit";

import { groupDeliverables, slotOf, useDownload } from "./files";

/**
 * 모든 팀의 제출 현황. 운영진만 본다.
 *
 * 팀이 줄이고 제출물이 칸이다. 인쇄소에 넘기기 전에 "누가 아직 안 냈나" 를 한눈에
 * 보려는 표라서, 낸 칸은 파일 이름(누르면 받는다)과 날짜를 적고 안 낸 칸은 "아직"
 * 이라고만 적는다. 색 배지를 쓰지 않아도 글자가 있는 칸과 없는 칸으로 읽힌다.
 *
 * 팀 로고의 세 가지(심볼 · 워드마크 · 조합형)는 한 칸에 모은다. 칸을 셋으로
 * 늘리면 표가 다섯 칸이 되어 파일 이름이 다 잘린다. 한 칸 안에 형태 이름 셋이
 * 서고, 낸 것만 눌러서 받는 글자가 된다.
 *
 * 좁은 화면에서는 표를 옆으로 밀지 않는다. 팀 하나가 한 묶음이 되고, 칸마다
 * 제출물 이름이 이름표로 붙는다.
 */
type Props = {
  teams: Team[];
  deliverables: Deliverable[];
  /** 모든 팀의 제출물. 새것부터. */
  submissions: Submission[];
  /** 이 표가 화면의 첫 내용인가(팀이 없는 운영진). 그러면 위 여백을 두지 않는다. */
  first: boolean;
};

export default function StaffBoard({ teams, deliverables, submissions, first }: Props) {
  const { download, busy, failed } = useDownload();
  const groups = groupDeliverables(deliverables);

  const listOf = (team: Team, d: Deliverable) =>
    submissions.filter((s) => s.deliverableId === d.id && s.teamId === team.id);
  // 다 낸 팀 수. 묶음은 그 안의 것을 모두 내야 낸 것으로 센다.
  const sent = (items: Deliverable[]) =>
    teams.filter((t) => items.every((d) => listOf(t, d).length > 0)).length;
  const name = (team: Team) => team.name ?? `팀 ${team.number}`;

  return (
    <S.Block $first={first} aria-labelledby="board-head">
      <S.BlockHead id="board-head">
        모든 팀 <span>운영진에게만 보입니다</span>
      </S.BlockHead>

      <div style={{ "--n": groups.length } as React.CSSProperties}>
        <S.BoardHead aria-hidden>
          <span>팀</span>
          {groups.map((g) => (
            <span key={g.key}>
              {g.title} · <CountUp value={sent(g.items)} />팀
            </span>
          ))}
        </S.BoardHead>

        <S.BoardRows>
          {teams.map((team) => (
            <S.BoardRow key={team.id}>
              <S.BoardTeam>
                <i>{team.number}</i>
                {/* 이름을 아직 안 정한 팀은 사람 이름으로 부른다. */}
                {team.name ? (
                  <b>{team.name}</b>
                ) : (
                  <b className="plain">{team.members.map((m) => m.name).join(" · ")}</b>
                )}
              </S.BoardTeam>

              {groups.map((g) => {
                if (g.items.length > 1) {
                  const latest = g.items.map((d) => ({ d, list: listOf(team, d) }));
                  const done = latest.filter((x) => x.list.length > 0);
                  const newest = done
                    .map((x) => x.list[0])
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
                  const bad = done.find((x) => failed?.id === x.list[0].id);
                  return (
                    <S.Cell key={g.key}>
                      <span>{g.title}</span>
                      {done.length === 0 ? (
                        <em>아직</em>
                      ) : (
                        <div>
                          <S.Kinds>
                            {latest.map(({ d, list }) => {
                              const label = slotOf(d, false).label;
                              const file = list[0];
                              return file ? (
                                <button
                                  key={d.id}
                                  type="button"
                                  disabled={busy === file.id}
                                  aria-label={`${name(team)} ${g.title} ${label} 받기: ${file.fileName}`}
                                  onClick={() => void download(file)}
                                >
                                  {label}
                                </button>
                              ) : (
                                <em key={d.id} aria-label={`${label} 아직`}>
                                  {label}
                                </em>
                              );
                            })}
                          </S.Kinds>
                          <small>
                            {bad && failed
                              ? failed.message
                              : `${g.items.length}개 중 ${done.length}개 · ${dotDate(newest.createdAt)}`}
                          </small>
                        </div>
                      )}
                    </S.Cell>
                  );
                }

                const d = g.items[0];
                const list = listOf(team, d);
                const latest = list[0];
                return (
                  <S.Cell key={g.key}>
                    <span>{g.title}</span>
                    {latest ? (
                      <div>
                        <button
                          type="button"
                          disabled={busy === latest.id}
                          aria-label={`${name(team)} ${g.title} 받기: ${latest.fileName}`}
                          onClick={() => void download(latest)}
                        >
                          {latest.fileName}
                        </button>
                        <small>
                          {failed?.id === latest.id
                            ? failed.message
                            : `${dotDate(latest.createdAt)}${list.length > 1 ? ` · ${list.length}번 올림` : ""}`}
                        </small>
                      </div>
                    ) : (
                      <em>아직</em>
                    )}
                  </S.Cell>
                );
              })}
            </S.BoardRow>
          ))}
        </S.BoardRows>
      </div>
    </S.Block>
  );
}
