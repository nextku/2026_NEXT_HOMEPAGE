import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { PencilSimple } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";

import PersonChip from "components/demoday/people/PersonChip";
import DemodayLayout from "components/demoday/Shell";
import TeamLogo, { hasLogo } from "components/demoday/teams/Logo";
import TeamForm from "components/demoday/teams/TeamForm";
import { safeHref } from "components/demoday/teams/url";
import { missingOf, useTeamEdit } from "components/demoday/teams/useTeamEdit";
import { useLink, useNow, useOverview } from "lib/demoday/context";
import { selectionName, statusText, teamName } from "lib/demoday/labels";
import { dotDate, koDate, opensText, phaseOf } from "lib/demoday/time";
import type { Overview, Round, Team } from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import * as H from "styles/demoday/hub";
import { Line } from "styles/demoday/shell";
import * as S from "styles/demoday/teams";

/**
 * 팀 소개.
 *
 * 위에서부터 이 팀이 누구인가(로고, 이름, 서비스, 솔루션 한 줄 소개, 링크), 누가
 * 있는가(팀원), 무엇을 써 왔는가(회차별 트래커) 순서다.
 *
 * 고칠 수 있는 사람은 그 팀 사람과 운영진이다. 자기 팀이면 "정보 고치기" 이고,
 * 운영진이 남의 팀을 볼 때는 "운영진으로 고치기" 다 - 자기 팀이 아닌 것을 알고
 * 누르게 한다. 팀원은 남의 팀에서 고치는 단추를 보지 않는다.
 *
 * 주소는 팀 번호다(/teams/2). 이름은 바뀌지만 번호는 바뀌지 않는다.
 */
export default function TeamPage() {
  const router = useRouter();
  const link = useLink();
  const { data } = useOverview();

  const team = data?.teams.find((t) => t.number === Number(router.query.number));
  const back = link("/members/demoday/teams");

  if (!data || !team) {
    return (
      <D.Page aria-busy={!data}>
        <Head>
          <title>팀 | NEXT</title>
        </Head>
        <Link href={back} passHref legacyBehavior>
          <D.Back>
            <ArrowLeft size={16} weight="bold" />팀
          </D.Back>
        </Link>
        <D.Head>
          <D.Title>{data ? "없는 팀입니다" : "팀"}</D.Title>
        </D.Head>
        {data ? (
          <D.Notice>팀 번호가 맞지 않습니다.</D.Notice>
        ) : (
          // 팀원 줄이 설 자리. 머리 아래에 같은 간격으로 둔다.
          [0, 1, 2, 3].map((i) => (
            <Line key={i} $h={16} $w={`${64 - i * 9}%`} style={{ marginTop: 36 }} />
          ))
        )}
      </D.Page>
    );
  }

  // 팀을 옮겨 다닐 때 쓰던 값이 다른 팀으로 넘어가지 않게 팀마다 새로 세운다.
  return <Loaded key={team.id} data={data} team={team} back={back} />;
}

TeamPage.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

function Loaded({ data, team, back }: { data: Overview; team: Team; back: string }) {
  const link = useLink();
  const now = useNow();
  const { viewer, rounds, people } = data;

  const mine = viewer.teamId === team.id;
  // 고칠 수 있는 사람: 그 팀 사람과 운영진. 서버의 정책도 같은 조건이다.
  const canEdit = mine || viewer.isAdmin;
  // 자기 팀이 아닌데 운영진이라 고칠 수 있는 경우. 단추와 제목이 그 사실을 말한다.
  const asStaff = canEdit && !mine;
  const edit = useTeamEdit(team);

  const title = teamName(team);
  // 이름을 정한 팀은 번호를 위에 작게 적는다. 이름이 없으면 제목이 곧 번호다.
  const kicker = [team.name?.trim() ? `팀 ${team.number}` : "", mine ? "내 팀" : ""]
    .filter(Boolean)
    .join(" · ");
  const sorted = rounds.slice().sort((a, b) => a.number - b.number);
  const links = team.links
    .map((l) => ({ label: l.label, href: safeHref(l.url) }))
    .filter((l): l is { label: string; href: string } => !!l.href);
  const service = team.serviceName?.trim();
  const tagline = team.tagline?.trim();
  const members = [...team.members.filter((m) => m.isLead), ...team.members.filter((m) => !m.isLead)];
  const missing = mine ? missingOf(team) : [];

  // 아직 열리지 않은 회차는 줄로 세우지 않는다. 갈 곳이 아니라 일정이라 한 줄로 줄인다.
  const opened = sorted.filter((r) => phaseOf(r, sorted, now) !== "upcoming");
  const later = sorted.filter((r) => phaseOf(r, sorted, now) === "upcoming");
  const nextRound = later[0];
  const beforeNext = nextRound && sorted.find((r) => r.number === nextRound.number - 1);

  return (
    <D.Page>
      <Head>
        <title>{`${title} | NEXT`}</title>
      </Head>
      <Link href={back} passHref legacyBehavior>
        <D.Back>
          <ArrowLeft size={16} weight="bold" />팀
        </D.Back>
      </Link>

      {edit.editing && edit.draft ? (
        <TeamForm
          team={team}
          draft={edit.draft}
          focus={edit.focus}
          asStaff={asStaff}
          onChange={edit.setDraft}
          onSubmit={(patch) => void edit.save(patch)}
          onCancel={edit.cancel}
          error={edit.error}
        />
      ) : (
        <S.Hero>
          <TeamLogo team={team} size={104} fallback={false} />
          <S.HeroText $solo={!hasLogo(team)}>
            {kicker && <D.Kicker>{kicker}</D.Kicker>}
            <D.Title>{title}</D.Title>
            {service && <S.Service>{service}</S.Service>}
            {tagline && (
              <>
                <S.PitchLabel>솔루션 한 줄 소개</S.PitchLabel>
                <S.Tagline>{tagline}</S.Tagline>
              </>
            )}
            {!service && !tagline && !team.name?.trim() && !mine && (
              <S.Unset>아직 팀 이름과 소개를 정하지 않았습니다.</S.Unset>
            )}
            {links.length > 0 && (
              <S.Links>
                {links.map((l, i) => (
                  <S.LinkPill key={`${l.href}-${i}`} href={l.href} target="_blank" rel="noopener noreferrer">
                    <span>{l.label}</span>
                    <ArrowUpRight size={15} weight="bold" />
                  </S.LinkPill>
                ))}
              </S.Links>
            )}

            {/* 내 팀에 비어 있는 것은 그 칸으로 바로 들어가는 단추로 알린다. */}
            {missing.length > 0 && (
              <S.Fill>
                {missing.map((m) => (
                  <S.FillButton key={m.field} type="button" onClick={() => edit.open(m.field)}>
                    <Plus size={15} weight="bold" />
                    {m.cta}
                  </S.FillButton>
                ))}
              </S.Fill>
            )}

            {canEdit && (
              <>
                <S.EditButton type="button" onClick={() => edit.open()}>
                  <PencilSimple size={16} />
                  {asStaff ? "운영진으로 고치기" : "정보 고치기"}
                </S.EditButton>
                {asStaff && (
                  <S.EditNote>
                    이 팀에 속하지 않았지만 운영진이라 고칠 수 있습니다. 고치면 이 팀이 보는
                    화면도 바로 바뀝니다.
                  </S.EditNote>
                )}
              </>
            )}
            {/* 읽어 주는 자리는 늘 둔다. 글자가 생길 때 알려지려면 먼저 있어야 한다. */}
            <S.Saved aria-live="polite">
              {edit.saving ? "저장 중…" : edit.saved ? "저장되었습니다" : ""}
            </S.Saved>
          </S.HeroText>
        </S.Hero>
      )}

      <S.Block style={{ marginTop: 0 }}>
        <S.BlockHead>
          팀원 <span>{team.members.length}명</span>
        </S.BlockHead>
        <S.List>
          {members.map((m) => {
            const who = m.profileId ? people[m.profileId] : undefined;
            return (
              <S.Person key={m.id}>
                <span>
                  <b>
                    {/* 가입한 사람은 이름에 프로필 카드가 달린다. 가입 전인 사람은 글자뿐이다. */}
                    <PersonChip id={m.profileId} name={m.name} />
                  </b>
                  {m.isLead && <small>팀장</small>}
                </span>
                <span>
                  {who?.label ?? ""}
                  {/* 가입 여부는 그 팀과 운영진에게만 알린다. 남에게 보일 일이 아니다. */}
                  {!m.profileId && canEdit ? "가입 전" : ""}
                </span>
              </S.Person>
            );
          })}
        </S.List>
      </S.Block>

      <S.Block>
        <S.BlockHead>
          트래커 <span>{mine ? "회차마다 한 장씩 씁니다" : "공개된 회차의 글은 누구나 읽습니다"}</span>
        </S.BlockHead>
        <S.List>
          {opened.map((round) => (
            <RoundRow
              key={round.id}
              round={round}
              rounds={sorted}
              team={team}
              data={data}
              now={now}
              mine={mine}
              href={link(`/members/demoday/tracker/${round.number}/${team.number}`)}
            />
          ))}
        </S.List>
        {nextRound && beforeNext && (
          <S.RoundLater>
            남은 회차 {later.length}개 · 다음 {nextRound.number}회차는 {koDate(nextRound.dueAt)} 마감,{" "}
            {opensText(beforeNext.dueAt)}
          </S.RoundLater>
        )}
      </S.Block>

      <D.DockSpace />
    </D.Page>
  );
}

/**
 * 회차 한 줄.
 *
 * 열 수 있는 줄만 링크다: 공개된 회차, 자기 팀의 회차, 그리고 운영진과 평가자에게는
 * 낸 글. 남의 팀의 공개 전 글은 열어도 볼 수 없으므로 누를 수 없는 줄로 둔다.
 * 눌렀다가 "볼 수 없습니다" 를 만나는 것보다 낫다. 아직 열리지 않은 회차는 이
 * 목록에 오지 않는다(위에서 한 줄로 줄인다).
 */
function RoundRow({
  round,
  rounds,
  team,
  data,
  now,
  mine,
  href,
}: {
  round: Round;
  rounds: Round[];
  team: Team;
  data: Overview;
  now: Date;
  mine: boolean;
  href: string;
}) {
  const brief = data.board.find((b) => b.teamId === team.id && b.roundId === round.id);
  const phase = phaseOf(round, rounds, now);
  const submitted = brief?.status === "submitted";
  const sel = selectionName(round);
  const picked = !!round.publishedAt && round.selectedTeamId === team.id;
  const reads = data.viewer.isAdmin || round.evaluatorIds.includes(data.viewer.id);

  let state: { kind: "done" | "doing" | "none"; text: string };
  if (phase === "writing") {
    const st = statusText(brief, round);
    state = { kind: submitted ? "done" : st.strong ? "doing" : "none", text: st.text };
  } else if (!submitted) {
    state = { kind: "none", text: "내지 않음" };
  } else if (phase === "published") {
    state = { kind: "done", text: "공개됨" };
  } else {
    state = { kind: "done", text: statusText(brief, round).text };
  }

  const body = (
    <>
      <S.RoundDate>{dotDate(round.dueAt)}</S.RoundDate>
      <S.RoundName>
        <b>{round.number}회차</b>
        {picked ? <em>{sel}</em> : sel ? <small>이 회차 뒤에 {sel}</small> : null}
      </S.RoundName>
    </>
  );

  if (phase === "published" || mine || (reads && submitted)) {
    return (
      <Link href={href} passHref legacyBehavior>
        <S.RoundLink>
          {body}
          <S.RoundEnd>
            <H.Status $kind={state.kind}>{state.text}</H.Status>
            <ArrowRight data-go size={16} weight="bold" aria-hidden />
          </S.RoundEnd>
        </S.RoundLink>
      </Link>
    );
  }
  return (
    <S.RoundStill>
      {body}
      <H.Status $kind={state.kind}>{state.text}</H.Status>
    </S.RoundStill>
  );
}
