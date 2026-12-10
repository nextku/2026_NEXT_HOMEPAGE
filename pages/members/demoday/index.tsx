import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { PencilSimple } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import Head from "next/head";
import Link from "next/link";
import React from "react";
import useSWR from "swr";

import Cover from "components/demoday/Cover";
import { PersonNames } from "components/demoday/people/PersonChip";
import DemodayLayout from "components/demoday/Shell";
import Stamp from "components/demoday/Stamp";
import { anchorOf, groupDeliverables } from "components/demoday/submit/files";
import EditSheet from "components/demoday/teams/EditSheet";
import TeamLogo, { hasLogo } from "components/demoday/teams/Logo";
import { memberNames } from "components/demoday/teams/names";
import TeamForm from "components/demoday/teams/TeamForm";
import { missingLine, missingOf, useTeamEdit } from "components/demoday/teams/useTeamEdit";
import { CountUp, useReveal } from "components/demoday/ui/Motion";
import { useDemoday, useLink, useNow, useOverview } from "lib/demoday/context";
import { countWord, filledCount } from "lib/demoday/doc";
import { hasPrize, memberLine, selectionName, statusText, teamName } from "lib/demoday/labels";
import { currentRound, dotDate, isLate, koDate, koDateTime, phaseOf, remainText } from "lib/demoday/time";
import { CRITERIA, writesTracker, type Overview, type Round, type Team } from "lib/demoday/types";
import * as S from "styles/demoday/hub";
import { Accent, Line } from "styles/demoday/shell";
import * as T from "styles/demoday/teams";

/**
 * 데모데이 개요.
 *
 * 색면은 셋뿐이다. 표지(언제, 어디서 출항하나), 잉크(이번 주에 내가 할 일), 흰 면(내 팀).
 * 들어온 사람이 여기서 알아야 하는 것은 그 세 가지이고, 나머지는 각자의 화면에 있다.
 *
 *   - 회차 일정은 표지의 눈금자가 말한다. 같은 날짜를 아래에 한 번 더 늘어놓지 않는다.
 *   - 여섯 팀이 이번 주에 냈는지는 잉크 면의 번호 여섯 개가 말한다. 누가 무엇을
 *     냈는지 자세히 보는 곳은 트래커다.
 *   - 팀 이름과 서비스 이름, 솔루션 한 줄 소개는 흰 면에서 바로 고친다. 고치러
 *     다른 화면에 가지 않는다.
 *
 * 팀이 없는 운영진에게는 흰 면이 여섯 팀의 이번 주 현황이 된다. 자기 팀이 없으니
 * 볼 것은 전체다.
 */
export default function DemodayHome() {
  const { data, error } = useOverview();

  return (
    <>
      <Head>
        <title>데모데이 | NEXT</title>
      </Head>
      {data ? <Loaded data={data} /> : error ? <Failed error={error} /> : <Loading />}
    </>
  );
}

DemodayHome.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

const kindOf = (status: ReturnType<typeof statusText>, submitted: boolean) =>
  submitted ? "done" : status.strong ? "doing" : "none";

function Loaded({ data }: { data: Overview }) {
  const now = useNow();
  const link = useLink();
  const { season, teams, rounds, viewer } = data;
  const round = currentRound(rounds, now);
  if (!round) return null;

  const myTeam = teams.find((t) => t.id === viewer.teamId);
  const published = rounds.filter((r) => r.publishedAt).sort((a, b) => b.number - a.number);
  const prizes = rounds.filter(hasPrize).sort((a, b) => a.number - b.number);

  return (
    <>
      <S.Stage>
        <Cover season={season} rounds={rounds} teams={teams.length} />

        <S.Pair>
          <ThisWeek data={data} round={round} myTeam={myTeam} />
          {myTeam ? (
            // 팀을 바꿔 보는 일(미리보기)에도 쓰던 값이 넘어가지 않게 팀마다 새로 세운다.
            <MyTeam key={myTeam.id} team={myTeam} />
          ) : (
            <SixTeams data={data} round={round} />
          )}
        </S.Pair>
      </S.Stage>

      <S.Body>
        {published.length > 0 && (
          <Reveal>
            <S.SectionHead>
              공개된 회차 <span>여섯 팀의 글과 평가를 읽습니다</span>
            </S.SectionHead>
            {published.map((r) => {
              const picked = teams.find((t) => t.id === r.selectedTeamId);
              return (
                <Link
                  key={r.id}
                  href={link(`/members/demoday/tracker?round=${r.number}`)}
                  passHref
                  legacyBehavior
                >
                  <S.PlainRow>
                    <span>
                      <b>
                        {r.number}회차
                        {picked ? ` · ${selectionName(r)} ${teamName(picked)}` : ""}
                      </b>
                      {picked && r.selectionNote && <small>{r.selectionNote}</small>}
                    </span>
                    <S.RowEnd>
                      {koDate(r.publishedAt as string)} 공개
                      <ArrowRight data-go size={16} weight="bold" aria-hidden />
                    </S.RowEnd>
                  </S.PlainRow>
                </Link>
              );
            })}
          </Reveal>
        )}

        <Reveal right={published.length > 0}>
          <S.SectionHead>
            평가 기준 <span>운영진이 이 네 가지를 봅니다</span>
          </S.SectionHead>
          <S.Criteria>
            {CRITERIA.map((c) => (
              <li key={c.key}>{c.ask}</li>
            ))}
          </S.Criteria>
          <S.Note>
            두 회차마다 한 팀을 뽑습니다.{" "}
            {prizes.length > 0 && (
              <>
                {prizes.map((r) => `${r.number}회차`).join("와 ")} 선정에는 <Accent>상금</Accent>이
                예정되어 있습니다.{" "}
              </>
            )}
            마감 뒤에 내거나 고치면 기록이 남고 점수에서 빠집니다.
          </S.Note>
        </Reveal>

        {(myTeam || viewer.isAdmin) && data.deliverables.length > 0 && (
          <Deliverables data={data} myTeam={myTeam} right={published.length === 0} />
        )}
      </S.Body>
    </>
  );
}

/** 아래 구역. 화면에 들어올 때 한 번 올라온다. */
function Reveal({ right, children }: { right?: boolean; children: React.ReactNode }) {
  const reveal = useReveal<HTMLElement>();
  return (
    <S.Half $right={right} {...reveal.props}>
      {children}
    </S.Half>
  );
}

/**
 * 이번 주.
 *
 * 보는 사람에 따라 말이 달라진다. 팀원에게는 자기 팀의 글, 평가자에게는 평가할
 * 글, 팀이 없는 운영진에게는 전체 진행을 말한다. 한 자리에 한 가지만.
 */
function ThisWeek({ data, round, myTeam }: { data: Overview; round: Round; myTeam?: Team }) {
  const now = useNow();
  const link = useLink();
  const { store } = useDemoday();
  const { teams, rounds, board, viewer } = data;

  // 내 팀 글은 본문까지 읽어 몇 항목을 채웠는지 센다. 남의 팀 것은 읽지 않는다.
  const { data: mine } = useSWR(
    myTeam ? ["dd/report", myTeam.id, round.id] : null,
    () => store.report(myTeam!.id, round.id),
  );

  const reviewing = rounds.filter(
    (r) => phaseOf(r, rounds, now) === "review" && r.evaluatorIds.includes(viewer.id),
  );
  const sent = (r: Round) => board.filter((x) => x.roundId === r.id && x.status === "submitted").length;

  if (!myTeam) {
    const target = reviewing[0];
    return (
      <S.InkField>
        <div>
          <S.Lead>이번 주</S.Lead>
          <S.Title>
            {target ? `${target.number}회차\n평가` : `${round.number}회차\n위클리 트래커`}
          </S.Title>
        </div>
        <S.Foot>
          {target ? (
            <p>
              여섯 팀 중{" "}
              <strong>
                <CountUp value={sent(target)} />팀
              </strong>
              이 냈습니다
              <br />
              평가자 <PersonNames ids={target.evaluatorIds} />
            </p>
          ) : (
            <p>
              {koDateTime(round.dueAt)} 마감 · {remainText(round.dueAt, now)}
              <br />
              여섯 팀 중{" "}
              <strong>
                <CountUp value={sent(round)} />팀
              </strong>
              이 냈습니다
            </p>
          )}
          <Link
            href={link(target ? `/members/demoday/review?round=${target.number}` : "/members/demoday/tracker")}
            passHref
            legacyBehavior
          >
            <S.FieldButton>{target ? "평가하기" : "트래커 보기"}</S.FieldButton>
          </Link>
        </S.Foot>
      </S.InkField>
    );
  }

  const tracker = (n: number) => link(`/members/demoday/tracker/${n}/${myTeam.number}`);
  const brief = board.find((b) => b.teamId === myTeam.id && b.roundId === round.id);
  const submitted = brief?.status === "submitted";
  const filled = mine ? filledCount(mine.content) : null;
  const late = brief && isLate(brief, round);

  // 마감이 지났는데 아직 내지 않은 지난 회차. 지금 쓰는 회차보다 먼저 알려야 한다.
  const overdue = rounds.find(
    (r) =>
      phaseOf(r, rounds, now) === "review" &&
      board.find((b) => b.teamId === myTeam.id && b.roundId === r.id)?.status === "draft",
  );

  return (
    <S.InkField>
      <div>
        <S.Lead>이번 주</S.Lead>
        <S.Title>{`${round.number}회차\n위클리 트래커`}</S.Title>
      </div>

      {submitted && brief?.submittedAt && (
        <S.StampSpot>
          <Stamp label={late ? "지각" : "제출"} date={dotDate(brief.submittedAt)} size={84} />
        </S.StampSpot>
      )}

      {/*
        여섯 팀의 이번 주. 팀마다 줄을 세우지 않고 번호 여섯 개로 줄였다 - 여기서
        알고 싶은 것은 "몇 팀이 냈나" 이고, 누가 냈는지는 번호로 충분하다.
      */}
      <Link href={link("/members/demoday/tracker")} passHref legacyBehavior>
        <S.Six aria-label={`여섯 팀 중 ${sent(round)}팀이 냈습니다. 트래커에서 보기`}>
          <S.SixRow aria-hidden>
            {teams.map((team) => {
              const b = board.find((x) => x.teamId === team.id && x.roundId === round.id);
              return (
                <S.SixChip key={team.id} $kind={kindOf(statusText(b, round), b?.status === "submitted")}>
                  <span>{team.number}</span>
                </S.SixChip>
              );
            })}
          </S.SixRow>
          <p aria-hidden>
            여섯 팀 중{" "}
            <strong>
              <CountUp value={sent(round)} />팀
            </strong>
            이 냈습니다
            <span data-go>
              <ArrowRight size={14} weight="bold" style={{ verticalAlign: "-2px" }} />
            </span>
          </p>
        </S.Six>
      </Link>

      <S.Foot>
        <div>
          <p>
            {koDateTime(round.dueAt)} 마감 · {remainText(round.dueAt, now)}
            <br />
            {submitted && brief?.submittedAt ? (
              <>{koDateTime(brief.submittedAt)}에 냈습니다</>
            ) : filled === null ? (
              " "
            ) : filled === 0 ? (
              "아직 시작하지 않았습니다"
            ) : (
              <>
                다섯 항목 중 <strong>{countWord(filled)}</strong> 작성
              </>
            )}
          </p>
          {overdue && (
            <Link href={tracker(overdue.number)} passHref legacyBehavior>
              <S.Sub>{overdue.number}회차를 아직 내지 않았습니다</S.Sub>
            </Link>
          )}
          {/* 팀에 속한 운영진도 평가자일 수 있다. 자기 글과 따로 알려준다. */}
          {reviewing[0] && (
            <Link href={link(`/members/demoday/review?round=${reviewing[0].number}`)} passHref legacyBehavior>
              <S.Sub>{reviewing[0].number}회차 평가를 맡았습니다</S.Sub>
            </Link>
          )}
        </div>
        <Link href={tracker(round.number)} passHref legacyBehavior>
          {submitted ? (
            <S.GhostButton>제출한 글 열기</S.GhostButton>
          ) : !writesTracker(viewer) ? (
            // 팀에 속한 운영진은 쓰지 않는다. 쓰는 단추 대신 읽으러 가는 길만 둔다.
            <S.GhostButton>팀 글 보기</S.GhostButton>
          ) : (
            <S.FieldButton>{filled ? "이어 쓰기" : "쓰기 시작"}</S.FieldButton>
          )}
        </Link>
      </S.Foot>
    </S.InkField>
  );
}

/**
 * 내 팀.
 *
 * 팀 이름, 서비스 이름, 솔루션 한 줄 소개, 로고. 정한 것은 보여주고, 비어 있는
 * 것은 무엇이 비었는지 말한 뒤 그 칸으로 바로 들어가는 단추를 준다. 고치는 창은
 * 이 화면 위에 뜬다.
 */
function MyTeam({ team }: { team: Team }) {
  const link = useLink();
  const edit = useTeamEdit(team);
  const missing = missingOf(team);
  const named = !!team.name?.trim();
  const service = team.serviceName?.trim();
  const tagline = team.tagline?.trim();
  const page = link(`/members/demoday/teams/${team.number}`);

  return (
    <S.SheetField aria-label="내 팀">
      <T.MineHead>
        <h3>내 팀{named ? ` · 팀 ${team.number}` : ""}</h3>
        <T.MineEdit type="button" onClick={() => edit.open()}>
          <PencilSimple size={15} />
          고치기
        </T.MineEdit>
      </T.MineHead>

      <Link href={page} passHref legacyBehavior>
        <T.MineBody data-plain={hasLogo(team) ? undefined : ""} aria-label={`${teamName(team)} 팀 화면`}>
          <TeamLogo team={team} size={64} />
          <T.MineName>
            <b>{teamName(team)}</b>
            {service && <span>{service}</span>}
          </T.MineName>
        </T.MineBody>
      </Link>

      {tagline && <T.MinePitch>{tagline}</T.MinePitch>}

      {missing.length > 0 && (
        <>
          <T.MineAsk>
            <strong>{missingLine(missing)}</strong>
            {/* 조사는 마지막 말의 받침을 따른다: 이름"을", 소개"를", 로고"를". */}
            {["tagline", "logo"].includes(missing[missing.length - 1].field) ? "를" : "을"}
            {missing.length === 1 && missing[0].field === "tagline"
              ? " 아직 적지 않았습니다."
              : " 아직 정하지 않았습니다."}
          </T.MineAsk>
          <T.Fill>
            {missing.map((m) => (
              <T.FillButton key={m.field} type="button" onClick={() => edit.open(m.field)}>
                <Plus size={15} weight="bold" />
                {m.cta}
              </T.FillButton>
            ))}
          </T.Fill>
        </>
      )}

      {/* 읽어 주는 자리는 늘 둔다. 글자가 생길 때 알려지려면 먼저 있어야 한다. */}
      <T.Saved aria-live="polite">
        {edit.saving ? "저장 중…" : edit.saved ? "저장되었습니다" : ""}
      </T.Saved>

      <div style={{ flex: 1 }} />
      <Link href={page} passHref legacyBehavior>
        <T.MineFoot>
          <span>{memberNames(team)}</span>
          <span>
            팀 화면
            <ArrowRight data-go size={14} weight="bold" aria-hidden />
          </span>
        </T.MineFoot>
      </Link>

      {edit.editing && edit.draft && (
        <EditSheet label="팀 정보 고치기" onClose={edit.cancel}>
          {(close) => (
            <TeamForm
              inSheet
              team={team}
              draft={edit.draft!}
              focus={edit.focus}
              onChange={edit.setDraft}
              onSubmit={(patch) => void edit.save(patch)}
              onCancel={close}
              error={edit.error}
            />
          )}
        </EditSheet>
      )}
    </S.SheetField>
  );
}

/** 팀이 없는 운영진이 보는 흰 면: 여섯 팀의 이번 주. */
function SixTeams({ data, round }: { data: Overview; round: Round }) {
  const link = useLink();
  const { teams, board } = data;
  /* 트래커 목록과 같다: 로고를 올린 팀이 하나라도 있으면 모든 줄에 로고 칸을 둔다. */
  const logos = teams.some(hasLogo);

  return (
    <S.SheetField>
      <S.FieldHead>{round.number}회차 · 여섯 팀</S.FieldHead>
      <S.FieldRows>
        {teams.map((team) => {
          const b = board.find((x) => x.teamId === team.id && x.roundId === round.id);
          const st = statusText(b, round);
          return (
            <Link key={team.id} href={link(`/members/demoday/teams/${team.number}`)} passHref legacyBehavior>
              <S.TeamRow $logo={logos}>
                <S.TeamNo>{team.number}</S.TeamNo>
                {logos && (
                  <S.TeamMark>
                    <TeamLogo team={team} size={30} fallback={false} />
                  </S.TeamMark>
                )}
                <S.TeamName>
                  {team.name && <b>{team.name}</b>}
                  {memberLine(team)}
                </S.TeamName>
                <S.Status $kind={kindOf(st, b?.status === "submitted")}>{st.text}</S.Status>
              </S.TeamRow>
            </Link>
          );
        })}
      </S.FieldRows>
    </S.SheetField>
  );
}

/**
 * 제출물.
 *
 * 팀원에게는 자기 팀이 무엇을 냈는지, 팀이 없는 운영진에게는 몇 팀이 냈는지를
 * 말한다. 줄마다 제출물 화면의 그 자리로 간다. 제출물 화면과 같은 것을 읽어 두므로
 * 넘어갔을 때 기다리지 않는다.
 */
function Deliverables({ data, myTeam, right }: { data: Overview; myTeam?: Team; right: boolean }) {
  const link = useLink();
  const { store } = useDemoday();
  const { data: submissions } = useSWR("dd/submissions", () => store.submissions());
  const groups = groupDeliverables(data.deliverables);

  return (
    <Reveal right={right}>
      <S.SectionHead>
        제출물 <span>발표 전에 팀마다 냅니다</span>
      </S.SectionHead>
      {groups.map((g) => {
        const has = (teamId: string, deliverableId: string) =>
          !!submissions?.some((s) => s.teamId === teamId && s.deliverableId === deliverableId);
        const due = g.items.find((d) => d.dueAt)?.dueAt;

        let state: { kind: "done" | "doing" | "none"; text: string };
        if (!submissions) {
          state = { kind: "none", text: "" };
        } else if (myTeam) {
          const n = g.items.filter((d) => has(myTeam.id, d.id)).length;
          state =
            n === g.items.length
              ? { kind: "done", text: "제출" }
              : n > 0
                ? { kind: "doing", text: `${g.items.length}개 중 ${n}개` }
                : { kind: "none", text: "아직 없음" };
        } else {
          const n = data.teams.filter((t) => g.items.every((d) => has(t.id, d.id))).length;
          state = { kind: n > 0 ? "doing" : "none", text: n > 0 ? `${n}팀 제출` : "아직 없음" };
        }

        return (
          <Link
            key={g.key}
            href={`${link("/members/demoday/submit")}#${anchorOf(g)}`}
            passHref
            legacyBehavior
          >
            <S.PlainRow>
              <span>
                <b>{g.title}</b>
                <small>
                  {g.items.length > 1
                    ? `${g.items.length}가지 형태로 냅니다`
                    : (g.items[0].description ?? "")}
                  {due ? ` · ${koDate(due)}까지` : ""}
                </small>
              </span>
              <S.RowEnd>
                <S.Status $kind={state.kind}>{state.text}</S.Status>
                <ArrowRight data-go size={16} weight="bold" aria-hidden />
              </S.RowEnd>
            </S.PlainRow>
          </Link>
        );
      })}
    </Reveal>
  );
}

/**
 * 읽는 동안의 자리 표시. 실제와 같은 자리에 같은 크기의 면 셋을 세워 둔다 -
 * 내용이 들어올 때 화면이 밀리지 않고, 면 위에 글자만 올라온다.
 */
function Loading() {
  return (
    <S.Stage aria-busy="true">
      <S.Ghost
        $tone="field"
        // 표지는 주황 면이 아니라 밤하늘이다(DESIGN.md 4).
        style={{ minHeight: "min(62vw, 560px)", background: "#0a0a0a", opacity: 1 }}
      />
      <S.Pair>
        <S.Ghost $tone="ink" style={{ minHeight: 300 }} />
        <S.SheetField style={{ minHeight: 300 }}>
          <Line $w="64px" />
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 30 }}>
            <Line $w="64px" $h={64} />
            <div style={{ flex: 1 }}>
              <Line $w="46%" $h={26} />
              <Line $w="32%" $h={15} style={{ marginTop: 10 }} />
            </div>
          </div>
          <Line $w="82%" $h={15} style={{ marginTop: 26 }} />
          <Line $w="54%" $h={15} style={{ marginTop: 10 }} />
        </S.SheetField>
      </S.Pair>
    </S.Stage>
  );
}

function Failed({ error }: { error: unknown }) {
  return (
    <S.Stage>
      <S.InkField>
        <div>
          <S.Lead>불러오지 못했습니다</S.Lead>
          <S.Title>{"잠시 뒤에\n다시 열어 주세요"}</S.Title>
        </div>
        <S.Foot>
          <p>{error instanceof Error ? error.message : "알 수 없는 오류"}</p>
        </S.Foot>
      </S.InkField>
    </S.Stage>
  );
}
