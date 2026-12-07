import Link from "next/link";
import React from "react";

import PersonChip from "components/demoday/people/PersonChip";
import TeamLogo from "components/demoday/teams/Logo";
import { useLink } from "lib/demoday/context";
import { teamName } from "lib/demoday/labels";
import type { Team } from "lib/demoday/types";
import * as S from "styles/demoday/doc";

/**
 * 트래커 한 장의 글머리에서 "누구의 글인가" 를 말하는 두 부품.
 *
 * 쓰는 화면, 읽는 화면, 평가 화면이 같은 글머리를 쓴다. 처음에는 회색 글 한 줄
 * ("팀 이름 · 이름 · 이름")이었는데, 평가자가 여섯 팀을 넘겨 볼 때 어느 팀의 누구
 * 글인지가 제목보다 작게 묻혔다(2026-12-07, 대표: 프로필이 뜨게, 더 좋게).
 *
 *   TeamKicker   제목 위. 팀 로고와 팀 이름. 누르면 팀 소개로 간다
 *   HeadFacts    제목 아래. 팀원(얼굴과 이름) · 제출 · 마감을 이름표와 값으로
 */

export function TeamKicker({ team, stamped = false }: { team: Team; stamped?: boolean }) {
  const link = useLink();
  return (
    <S.TeamKicker $stamped={stamped}>
      <Link href={link(`/members/demoday/teams/${team.number}`)} passHref legacyBehavior>
        <a>
          {/* 로고가 없으면 이름만 둔다. 번호 타일을 세우면 "팀 3" 옆에 3 이 한 번 더 선다. */}
          <TeamLogo team={team} size={24} fallback={false} />
          <span>{teamName(team)}</span>
        </a>
      </Link>
    </S.TeamKicker>
  );
}

export type HeadFact = {
  label: string;
  value: React.ReactNode;
  /** 값 옆에 옅게 붙는 말. "3일 남음" 처럼 값을 풀어 주는 것만. */
  note?: string;
};

export function HeadFacts({ team, facts }: { team: Team; facts: HeadFact[] }) {
  return (
    <S.Facts>
      {team.members.length > 0 && (
        <S.Fact>
          <dt>팀원</dt>
          <dd>
            {/* 얼굴이 붙은 이름은 단추다. 올리거나 누르면 그 사람의 카드가 뜬다. */}
            <S.People>
              {team.members.map((m) => (
                <PersonChip key={m.id} id={m.profileId} name={m.name} face={24} />
              ))}
            </S.People>
          </dd>
        </S.Fact>
      )}
      {facts.map((f) => (
        <S.Fact key={f.label}>
          <dt>{f.label}</dt>
          <dd>
            {f.value}
            {f.note && <small>{f.note}</small>}
          </dd>
        </S.Fact>
      ))}
    </S.Facts>
  );
}
