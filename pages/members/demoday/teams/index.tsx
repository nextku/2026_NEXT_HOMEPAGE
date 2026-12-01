import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import Head from "next/head";
import Link from "next/link";
import React from "react";

import DemodayLayout from "components/demoday/Shell";
import TeamLogo, { hasLogo } from "components/demoday/teams/Logo";
import { memberNames } from "components/demoday/teams/names";
import { missingLine, missingOf } from "components/demoday/teams/useTeamEdit";
import { useLink, useOverview } from "lib/demoday/context";
import { teamName } from "lib/demoday/labels";
import type { Team } from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import { Line } from "styles/demoday/shell";
import * as S from "styles/demoday/teams";

/**
 * 팀 목록.
 *
 * 이 화면이 답하는 것은 "누가 무엇을 만드는가" 하나다. 줄마다 로고(없으면 번호),
 * 팀 이름과 서비스 이름, 솔루션 한 줄 소개, 팀원이 있다. 트래커를 냈는지는
 * 트래커 화면의 일이라 여기 두지 않는다 - 같은 상태가 세 화면에 있으면 어느 것도
 * 제자리가 아니다.
 *
 * 내 팀은 맨 위에 따로 선다. 이 화면에 가장 자주 오는 까닭이 자기 팀 화면으로
 * 가는 것이고, 비어 있는 것이 있으면 여기서 먼저 알려야 채운다.
 */
export default function TeamsIndex() {
  const { data } = useOverview();

  if (!data) {
    return (
      <D.Page aria-busy="true">
        <Head>
          <title>팀 | NEXT</title>
        </Head>
        <D.Head>
          <D.Title>팀</D.Title>
        </D.Head>
        {/* 실제 줄과 같은 자리: 로고 칸, 이름 줄, 소개 줄. */}
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 0" }}>
            <Line $w="52px" $h={52} />
            <div style={{ flex: 1 }}>
              <Line $w={`${46 - i * 5}%`} $h={18} />
              <Line $w={`${72 - i * 8}%`} $h={14} style={{ marginTop: 10 }} />
            </div>
          </div>
        ))}
      </D.Page>
    );
  }

  const { teams, viewer } = data;
  const mine = teams.find((t) => t.id === viewer.teamId);
  const others = teams.filter((t) => t.id !== viewer.teamId);

  return (
    <D.Page>
      <Head>
        <title>팀 | NEXT</title>
      </Head>
      <D.Head>
        <D.Title>팀</D.Title>
      </D.Head>

      {mine && (
        <>
          <S.GroupHead>내 팀</S.GroupHead>
          <S.Rows>
            <TeamRow team={mine} mine />
          </S.Rows>
        </>
      )}

      <S.GroupHead>
        {mine ? "다른 팀" : "모든 팀"} <span>{others.length}팀</span>
      </S.GroupHead>
      <S.Rows>
        {others.map((team) => (
          <TeamRow key={team.id} team={team} />
        ))}
      </S.Rows>
      <D.DockSpace />
    </D.Page>
  );
}

TeamsIndex.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

function TeamRow({ team, mine = false }: { team: Team; mine?: boolean }) {
  const link = useLink();
  const tagline = team.tagline?.trim();
  const missing = mine ? missingOf(team) : [];

  return (
    <Link href={link(`/members/demoday/teams/${team.number}`)} passHref legacyBehavior>
      <S.Row $mine={mine}>
        <S.RowLogo>
          <TeamLogo team={team} size={mine ? 64 : 52} />
        </S.RowLogo>
        <S.RowName $mine={mine}>
          <b>{teamName(team)}</b>
          {team.serviceName}
        </S.RowName>
        <S.RowRest>
          {tagline && <span>{tagline}</span>}
          {/* 내 팀에 비어 있는 것이 있으면 여기서 먼저 알린다. 눌러 들어가면 채우는 단추가 있다. */}
          {missing.length > 0 && <span data-missing>아직 비어 있는 것: {missingLine(missing)}</span>}
          <span>
            {/* 로고가 번호 자리를 차지한 줄에는 번호를 글자로 적어 둔다. */}
            {hasLogo(team) && team.name?.trim() ? `팀 ${team.number} · ` : ""}
            {memberNames(team)}
          </span>
        </S.RowRest>
        <S.RowGo data-go aria-hidden>
          <ArrowRight size={17} weight="bold" />
        </S.RowGo>
      </S.Row>
    </Link>
  );
}
