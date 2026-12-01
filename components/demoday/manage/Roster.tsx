import Link from "next/link";
import React from "react";

import PersonChip from "components/demoday/people/PersonChip";
import { useLink } from "lib/demoday/context";
import type { Overview } from "lib/demoday/types";
import * as H from "styles/demoday/hub";
import * as S from "styles/demoday/manage";

/**
 * 팀 가입.
 *
 * 운영진이 여기서 알아야 하는 것은 "누가 아직 가입하지 않았는가" 하나다. 가입하지
 * 않은 사람은 자기 팀 글을 열 수 없고 알림도 받는 주소로만 간다.
 *
 * 처음에는 여섯 팀의 명단을 전부 늘어놓았다. 팀 화면에 이미 있는 것이고, 모두
 * 가입한 팀의 줄은 여기서 할 일이 없다. 그래서 챙길 사람이 있는 팀만 줄로 두고,
 * 나머지는 한 문장으로 줄였다. 모두 가입했으면 줄이 하나도 없다.
 *
 * 바꾸는 손잡이는 없다. 가입 승인은 운영진 화면에서 하고, 승인되면 명단의 주소나
 * 이름으로 팀에 저절로 이어진다.
 */
export default function Roster({ data }: { data: Overview }) {
  const link = useLink();
  const all = data.teams.flatMap((t) => t.members);
  const joined = all.filter((m) => m.profileId).length;
  const waiting = data.teams.filter((t) => t.members.some((m) => !m.profileId));
  const settled = data.teams.length - waiting.length;

  return (
    <S.Section id="teams" aria-labelledby="h-teams">
      <S.Head id="h-teams">
        팀 가입{" "}
        <span>
          {joined === all.length
            ? `${all.length}명 모두 가입했습니다`
            : `${all.length}명 중 ${all.length - joined}명이 아직 가입하지 않았습니다`}
        </span>
      </S.Head>

      {waiting.map((team) => {
        const here = team.members.filter((m) => m.profileId).length;
        return (
          <S.Row key={team.id} style={{ gridTemplateColumns: "38px minmax(0, 1fr) auto" }}>
            <H.TeamNo>{team.number}</H.TeamNo>
            <S.Members>
              {team.name && <b>{team.name}</b>}
              <span>
                {team.members.map((m, i) => (
                  <React.Fragment key={m.id}>
                    {i > 0 && " · "}
                    {m.profileId ? (
                      <PersonChip id={m.profileId} name={m.name} />
                    ) : (
                      <i>
                        {m.name}
                        <small>가입 전</small>
                      </i>
                    )}
                    {m.isLead && " (팀장)"}
                  </React.Fragment>
                ))}
              </span>
            </S.Members>
            <H.Status $kind="doing">
              {team.members.length}명 중 {here}명
            </H.Status>
          </S.Row>
        );
      })}

      <S.Note>
        {waiting.length > 0 && settled > 0 && `나머지 ${settled}팀은 모두 가입했습니다. `}
        팀 구성은 <Link href={link("/members/demoday/teams")}>팀 화면</Link>에서 보고, 가입 신청의
        승인은 <a href="/admin">운영진 화면</a>에서 합니다. 승인되면 명단의 메일 주소나 이름으로
        팀에 자동으로 이어집니다.
      </S.Note>
    </S.Section>
  );
}
