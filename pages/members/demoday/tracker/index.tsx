import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import useSWR from "swr";

import Face from "components/demoday/people/Face";
import { PersonNames } from "components/demoday/people/PersonChip";
import Results from "components/demoday/review/Results";
import RoundRail from "components/demoday/RoundRail";
import DemodayLayout from "components/demoday/Shell";
import Stamp from "components/demoday/Stamp";
import TeamLogo, { hasLogo } from "components/demoday/teams/Logo";
import { CountUp } from "components/demoday/ui/Motion";
import { useDemoday, useHere, useLink, useNow, useOverview } from "lib/demoday/context";
import { countWord, filledCount } from "lib/demoday/doc";
import { hasPrize, memberLine, selectionName, statusText, teamName } from "lib/demoday/labels";
import {
  currentRound,
  dotDate,
  isAutoSubmit,
  isLate,
  koDateTime,
  opensText,
  phaseOf,
  remainText,
} from "lib/demoday/time";
import { writesTracker, type Here, type Overview, type Round, type Team } from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import * as H from "styles/demoday/hub";
import * as S from "styles/demoday/rounds";
import { Accent, Line } from "styles/demoday/shell";

/**
 * 트래커.
 *
 * 이 화면은 이번 주 회차다. 위에서부터 몇 회차인지와 언제까지인지, 내 팀이
 * 어디까지 썼는지와 할 일 하나, 여섯 팀 가운데 누가 냈는지가 놓인다.
 *
 * 여섯 회차를 같은 크기의 탭으로 늘어놓지 않는다. 중요한 것은 이번 주이고,
 * 나머지 회차에 대해 알아야 하는 것은 "언제인가" 뿐이다. 일정은 옆(좁은 화면에서는
 * 아래)에 작게 선다. 지난 회차는 거기서 눌러 결과를 보고, 아직 열리지 않은 회차는
 * 누를 수 없다 - 회차는 앞 회차의 마감이 지나야 열린다(평가가 끝났는지와 무관하다).
 */
export default function TrackerIndex() {
  const router = useRouter();
  const link = useLink();
  const now = useNow();
  const { data } = useOverview();

  if (!data) return <Loading />;

  const rounds = data.rounds.slice().sort((a, b) => a.number - b.number);
  const current = currentRound(rounds, now) ?? rounds[0];
  const asked = rounds.find((r) => r.number === Number(router.query.round));
  // 아직 열리지 않은 회차를 주소로 찾아와도 열어 주지 않는다. 이번 주를 보여주고 까닭을 말한다.
  const closed = asked && phaseOf(asked, rounds, now) === "upcoming" ? asked : null;
  const round = asked && !closed ? asked : current;
  const phase = phaseOf(round, rounds, now);
  const prevOfClosed = closed && rounds.find((r) => r.number === closed.number - 1);

  const hrefOf = (r: Round) =>
    link(r.id === current.id ? "/members/demoday/tracker" : `/members/demoday/tracker?round=${r.number}`);

  return (
    <S.Page>
      <Head>
        <title>{`${round.number}회차 트래커 | NEXT`}</title>
      </Head>

      {/* 회차를 옮기면 본문만 새로 올라온다. 일정은 제자리에 있고 고른 줄만 바뀐다. */}
      <S.Main key={round.id}>
        {round.id !== current.id && (
          <Link href={hrefOf(current)} passHref legacyBehavior scroll={false}>
            <S.Back>
              <ArrowLeft size={16} weight="bold" />
              이번 주 {current.number}회차
            </S.Back>
          </Link>
        )}

        {closed && prevOfClosed && (
          <D.Notice style={{ marginTop: 14 }}>
            {closed.number}회차는 아직 열리지 않았습니다. {opensText(prevOfClosed.dueAt)}.
          </D.Notice>
        )}

        {phase === "published" ? (
          // 공개된 회차는 결과로 보여준다. 여섯 팀의 글과 평가가 여기서 열린다.
          <div style={{ marginTop: 14 }}>
            <Results data={data} round={round} />
          </div>
        ) : (
          <Open data={data} round={round} rounds={rounds} now={now} thisWeek={round.id === current.id} />
        )}
      </S.Main>

      <RoundRail season={data.season} rounds={rounds} now={now} viewing={round} hrefOf={hrefOf} />
    </S.Page>
  );
}

TrackerIndex.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

/** 아직 공개되지 않은 회차: 쓰는 중이거나, 마감이 지나 평가 중이다. */
function Open({
  data,
  round,
  rounds,
  now,
  thisWeek,
}: {
  data: Overview;
  round: Round;
  rounds: Round[];
  now: Date;
  thisWeek: boolean;
}) {
  const link = useLink();
  const here = useHere();
  const { teams, board, viewer } = data;
  const phase = phaseOf(round, rounds, now);
  const sel = selectionName(round);
  const myTeam = teams.find((t) => t.id === viewer.teamId);
  const sent = board.filter((b) => b.roundId === round.id && b.status === "submitted").length;
  /* 로고를 올린 팀이 하나라도 있으면 모든 줄에 로고 칸을 둔다(이름의 시작선을 맞춘다). */
  const logos = teams.some(hasLogo);
  const lastResult = rounds.filter((r) => r.publishedAt).sort((x, y) => y.number - x.number)[0];
  const picked = lastResult && teams.find((t) => t.id === lastResult.selectedTeamId);
  // 낸 글을 읽을 수 있는 사람: 운영진과 이 회차의 평가자. 서버의 정책과 같다.
  const reads = viewer.isAdmin || round.evaluatorIds.includes(viewer.id);

  return (
    <>
      <S.Head>
        <S.Kicker>{thisWeek ? "이번 주 위클리 트래커" : "평가 중인 회차"}</S.Kicker>
        <S.Title>
          {round.number}회차
          {sel && <small>이 회차 뒤에 {sel}</small>}
        </S.Title>
        {phase === "writing" ? (
          <S.Due>
            {koDateTime(round.dueAt)} 마감 <span>· {remainText(round.dueAt, now)}</span>
          </S.Due>
        ) : (
          <>
            <S.Due>{koDateTime(round.dueAt)}에 마감했습니다</S.Due>
            <S.Lead>운영진이 평가하고 있습니다. 평가가 끝나면 여섯 팀의 글이 모두 공개됩니다.</S.Lead>
          </>
        )}
        {/* 상금이 있는 회차에서만 서는 한 문장. 마감 다음에 읽힌다(DESIGN.md 5-1). */}
        {hasPrize(round) && (
          <S.Stake>
            {sel}에 <Accent>상금</Accent>이 예정되어 있습니다
          </S.Stake>
        )}
      </S.Head>

      {myTeam && (
        <Mine
          data={data}
          round={round}
          team={myTeam}
          late={phase === "review"}
          // 나는 뺀다. 내가 다른 창에서 열어 둔 것을 나에게 알릴 까닭이 없다.
          writing={inside(here, myTeam, round).filter((m) => m.profileId !== viewer.id)}
        />
      )}

      {/*
        좁은 화면에서는 일정이 맨 아래에 있다. 방금 공개된 결과는 거기까지 내려가지
        않아도 닿아야 해서, 가장 최근 결과로 가는 줄 하나를 여기에 둔다. 넓은
        화면에서는 옆의 일정이 같은 일을 하므로 그리지 않는다.
      */}
      {thisWeek && lastResult && (
        <Link href={link(`/members/demoday/tracker?round=${lastResult.number}`)} passHref legacyBehavior scroll={false}>
          <S.News>
            <span>
              <b>{lastResult.number}회차 결과가 공개되었습니다</b>
              {picked && ` · ${selectionName(lastResult)} ${teamName(picked)}`}
            </span>
            <ArrowRight size={16} weight="bold" aria-hidden />
          </S.News>
        </Link>
      )}

      <S.Board aria-labelledby="board-head">
        <S.BoardHead id="board-head">
          여섯 팀
          <span>
            <strong>
              <CountUp value={sent} />팀
            </strong>{" "}
            제출
          </span>
        </S.BoardHead>
        <S.Rows>
          {teams.map((team) => {
            const brief = board.find((b) => b.teamId === team.id && b.roundId === round.id);
            const st = statusText(brief, round);
            const submitted = brief?.status === "submitted";
            const kind = submitted ? "done" : st.strong ? "doing" : "none";
            const mine = team.id === viewer.teamId;
            const faces = <HereFaces who={inside(here, team, round)} people={data.people} />;
            const body = (
              <>
                <H.TeamNo>{team.number}</H.TeamNo>
                {logos && (
                  <H.TeamMark>
                    <TeamLogo team={team} size={30} fallback={false} />
                  </H.TeamMark>
                )}
                <H.TeamName>
                  {team.name && <b>{team.name}</b>}
                  {memberLine(team)}
                  {mine ? " · 내 팀" : ""}
                </H.TeamName>
              </>
            );
            /*
               열 수 있는 줄만 링크다: 내 팀의 글, 그리고 운영진과 평가자에게는 낸 글.
               남의 팀의 공개 전 글은 눌러도 볼 수 없으므로 누를 수 없는 줄로 둔다.
            */
            if (mine || (reads && submitted)) {
              return (
                <Link
                  key={team.id}
                  href={link(`/members/demoday/tracker/${round.number}/${team.number}`)}
                  passHref
                  legacyBehavior
                >
                  <H.TeamRow $logo={logos}>
                    {body}
                    <S.RowEnd>
                      {faces}
                      <H.Status $kind={kind}>{st.text}</H.Status>
                      <ArrowRight data-go size={16} weight="bold" aria-hidden />
                    </S.RowEnd>
                  </H.TeamRow>
                </Link>
              );
            }
            return (
              <H.TeamRow key={team.id} as="div" $logo={logos}>
                {body}
                <S.RowEnd>
                  {faces}
                  <H.Status $kind={kind}>{st.text}</H.Status>
                </S.RowEnd>
              </H.TeamRow>
            );
          })}
        </S.Rows>
        <S.Note>
          {round.evaluatorIds.length > 0 && (
            <>
              평가자 <PersonNames ids={round.evaluatorIds} /> ·{" "}
            </>
          )}
          공개 전에는 자기 팀의 글만 열립니다. 얼굴은 지금 그 팀의 글을 열어 둔 사람입니다.
        </S.Note>
      </S.Board>
    </>
  );
}

type Seat = Team["members"][number] & { profileId: string };

/**
 * 지금 이 팀의 이 회차 글에 들어와 있는 팀원.
 *
 * 접속 상태는 보낸 쪽이 적은 값이다. 그 팀의 명단에 있는 사람만 고르고, 이름은
 * 명단에서 읽는다 - 받은 값을 그대로 화면에 쓰지 않는다.
 */
function inside(here: Here[], team: Team, round: Round): Seat[] {
  if (here.length === 0) return [];
  return team.members.filter(
    (m): m is Seat =>
      !!m.profileId &&
      here.some((h) => h.profileId === m.profileId && h.teamId === team.id && h.roundId === round.id),
  );
}

/** 목록의 한 줄에 서는 얼굴들. 셋까지 보이고 나머지는 수로. 아무도 없으면 그리지 않는다. */
function HereFaces({ who, people }: { who: Seat[]; people: Overview["people"] }) {
  if (who.length === 0) return null;
  const label = `지금 쓰는 중: ${who.map((m) => m.name).join(", ")}`;
  return (
    <S.Here role="img" aria-label={label} title={label}>
      {who.slice(0, 3).map((m) => (
        <Face key={m.profileId} id={m.profileId} name={m.name} src={people[m.profileId]?.avatarUrl} size={22} />
      ))}
      {who.length > 3 && <small>+{who.length - 3}</small>}
    </S.Here>
  );
}

/**
 * 내 팀의 이 회차.
 *
 * 상태를 큰 글자로 말하고 단추는 하나만 둔다. 쓰는 중이면 "이어 쓰기", 냈으면
 * 조용한 "제출한 글 열기" - 끝낸 일에 주황 단추를 주면 또 눌러야 할 것처럼 보인다.
 *
 * 팀에 속한 운영진은 쓰지 않는다. 그렇다고 적고, 단추는 조용한 "팀 글 보기" 다.
 */
function Mine({
  data,
  round,
  team,
  late,
  writing,
}: {
  data: Overview;
  round: Round;
  team: Team;
  late: boolean;
  /** 지금 이 글을 열어 둔 팀원(나는 뺀 것). */
  writing: Seat[];
}) {
  const link = useLink();
  const { store } = useDemoday();
  const brief = data.board.find((b) => b.teamId === team.id && b.roundId === round.id);
  const submitted = brief?.status === "submitted";
  const writes = writesTracker(data.viewer);

  // 내 팀 글은 본문까지 읽어 몇 항목을 채웠는지 센다. 개요와 같은 것을 읽으므로 대개 이미 있다.
  const { data: report } = useSWR(["dd/report", team.id, round.id], () => store.report(team.id, round.id));
  const filled = report ? filledCount(report.content) : null;

  const state =
    submitted && brief?.submittedAt
      ? isAutoSubmit(brief, round)
        ? "마감 때 쓴 글이 자동으로 제출되었습니다"
        : `${koDateTime(brief.submittedAt)}에 냈습니다`
      : filled === null
        ? " "
        : filled === 0
          ? "아직 시작하지 않았습니다"
          : `다섯 항목 중 ${countWord(filled)} 작성`;

  return (
    <S.Mine aria-label="내 팀의 이번 회차">
      <S.MineText>
        <small>내 팀 · {teamName(team)}</small>
        <b>{state}</b>
        {late && !submitted && <p>마감이 지났습니다. 지금 내면 지각으로 기록되고 점수에서 빠집니다.</p>}
        {late && submitted && <p>마감 뒤에 고치면 수정 기록이 남고, 의미 있는 수정이면 감점됩니다.</p>}
        {!late && submitted && <p>마감 전까지는 다시 고칠 수 있습니다.</p>}
        {!late && !submitted && !!filled && <p>마감이 되면 쓰던 글이 그대로 제출됩니다.</p>}
        {writing.length > 0 && <p>지금 {writing.map((m) => m.name).join(", ")} 님이 쓰고 있습니다.</p>}
        {!writes && <p>운영진은 위클리 트래커를 쓰지 않습니다. 글은 팀원이 쓰고 냅니다.</p>}
      </S.MineText>

      {submitted && brief?.submittedAt && (
        <S.MineStamp>
          <Stamp label={isLate(brief, round) ? "지각" : "제출"} date={dotDate(brief.submittedAt)} size={72} />
        </S.MineStamp>
      )}

      <Link href={link(`/members/demoday/tracker/${round.number}/${team.number}`)} passHref legacyBehavior>
        {submitted ? (
          <H.GhostButton>제출한 글 열기</H.GhostButton>
        ) : !writes ? (
          <H.GhostButton>팀 글 보기</H.GhostButton>
        ) : (
          <H.FieldButton>{late ? "지금 내기" : filled ? "이어 쓰기" : "쓰기 시작"}</H.FieldButton>
        )}
      </Link>
    </S.Mine>
  );
}

/** 읽는 동안. 제목, 내 팀 면, 여섯 줄, 옆의 일정까지 실제와 같은 자리에 둔다. */
function Loading() {
  return (
    <S.Page aria-busy="true">
      <Head>
        <title>트래커 | NEXT</title>
      </Head>
      <S.Main>
        <S.Head>
          <Line $w="150px" $h={15} />
          <Line $w="180px" $h={50} style={{ marginTop: 12 }} />
          <Line $w="260px" $h={19} style={{ marginTop: 18 }} />
        </S.Head>
        <Line $h={132} />
        <div style={{ marginTop: 52 }}>
          <Line $w="70px" $h={15} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Line key={i} $h={16} $w={`${88 - i * 6}%`} style={{ marginTop: 34 }} />
          ))}
        </div>
      </S.Main>
      <S.Rail aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <Line key={i} $h={15} $w={`${70 - i * 8}%`} style={{ margin: "0 12px 22px" }} />
        ))}
      </S.Rail>
    </S.Page>
  );
}
