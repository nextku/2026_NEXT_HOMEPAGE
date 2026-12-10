import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { ClockCounterClockwise } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";
import { LockSimple } from "@phosphor-icons/react/dist/csr/LockSimple";
import dynamic from "next/dynamic";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect } from "react";
import styled from "styled-components";
import useSWR from "swr";

import Comments from "components/demoday/comments/Comments";
import { HeadFacts, TeamKicker, type HeadFact } from "components/demoday/DocHead";
import { HistoryPanel, HistoryView, useHistoryState } from "components/demoday/editor/History";
import Reader from "components/demoday/editor/Reader";
import Feedback, { FeedbackJump } from "components/demoday/review/Feedback";
import DemodayLayout from "components/demoday/Shell";
import { useDemoday, useLink, useNow, useOverview } from "lib/demoday/context";
import { hasPrize, selectionName, teamName } from "lib/demoday/labels";
import {
  currentRound,
  isAutoSubmit,
  koDateTime,
  opensText,
  phaseOf,
  remainText,
  submitWord,
} from "lib/demoday/time";
import { writesTracker } from "lib/demoday/types";
import { NARROW, WIDE, poster } from "styles/demoday/base";
import * as S from "styles/demoday/doc";
import { Shift } from "styles/demoday/history";
import * as R from "styles/demoday/review";
import { Accent, Line } from "styles/demoday/shell";

/*
 * 쓰는 화면은 브라우저에서만 불러온다. Yjs 가 서버에서 한 번, 브라우저에서 한 번
 * 따로 들어오면 서로 다른 문서로 취급되어 동기화가 깨진다.
 */
const Workspace = dynamic(() => import("components/demoday/editor/Workspace"), {
  ssr: false,
  loading: () => <Skeleton />,
});

/**
 * 트래커 한 장.
 *
 * 주소는 회차 번호와 팀 번호다(/tracker/1/2). 사람이 읽을 수 있어야 카톡으로
 * 주고받을 때 어느 글인지 안다.
 */
export default function TrackerPage() {
  const router = useRouter();
  const link = useLink();
  const { store } = useDemoday();
  const now = useNow();
  const { data } = useOverview();

  const roundNo = Number(router.query.round);
  const teamNo = Number(router.query.team);
  const round = data?.rounds.find((r) => r.number === roundNo);
  const team = data?.teams.find((t) => t.number === teamNo);

  const key = round && team ? ["dd/report", team.id, round.id] : null;
  const { data: report, isLoading } = useSWR(key, () => store.report(team!.id, round!.id));
  /*
     버전 기록. 글 옆에 목록이 서고, 고른 버전이 글의 자리에 대신 들어온다.
     열려 있는지와 어느 버전인지는 주소에 적힌다(뒤로 가기로 닫힌다).
  */
  const history = useHistoryState();

  /*
     공개된 글을 열면 읽은 것으로 센다. 서버가 사람마다 한 번만, 자기 팀은 빼고
     센다. 세는 데 실패해도 읽는 데는 지장이 없으므로 조용히 넘어간다.
  */
  const published = !!round?.publishedAt;
  const reportId = report?.id;
  useEffect(() => {
    if (!published || !reportId) return;
    void store.markViewed(reportId).catch(() => undefined);
  }, [store, published, reportId]);

  if (!data) return <Frame title="트래커" back={link("/members/demoday/tracker")} />;

  if (!round || !team) {
    return (
      <Frame title="없는 글입니다" back={link("/members/demoday/tracker")}>
        <S.Notice>회차나 팀 번호가 맞지 않습니다.</S.Notice>
      </Frame>
    );
  }

  const mine = data.viewer.teamId === team.id;
  // 팀에 속한 운영진. 자기 팀 글을 읽기만 한다(lib/demoday/types.ts 의 writesTracker).
  const staffOnTeam = mine && !writesTracker(data.viewer);
  const phase = phaseOf(round, data.rounds, now);
  /*
     아직 열리지 않은 회차. 앞 회차의 마감이 지나야 열린다(평가가 끝났는지와는
     무관하다). 열리기 전에는 누구도 쓸 수 없고, 쓰는 화면을 세우지도 않는다 -
     다음 주 글을 이번 주에 미리 써 두면 "그 주에 한 것" 을 적는 글이 아니게 된다.
  */
  const closed = phase === "upcoming";
  const canEdit = mine && !staffOnTeam && !closed && phase !== "published";
  const sel = selectionName(round);
  const brief = data.board.find((b) => b.teamId === team.id && b.roundId === round.id);
  const lateEdits = brief?.lateEdits ?? 0;
  const views = brief?.viewCount ?? 0;
  const prev = data.rounds.find((r) => r.number === round.number - 1);
  // 지금 쓰는 회차. 닫힌 회차에 들어온 사람을 그리로 보낸다.
  const open = currentRound(data.rounds, now);
  const openNow = open && phaseOf(open, data.rounds, now) === "writing" ? open : null;
  const isEvaluator = round.evaluatorIds.includes(data.viewer.id);
  const submitted = brief?.status === "submitted";
  // 평가자가 트래커 목록으로 들어왔을 때. 평가 화면으로 건너가는 길을 바로 준다.
  const toReview =
    phase === "review" && !mine && submitted && (isEvaluator || data.viewer.isAdmin)
      ? link(`/members/demoday/review/${round.number}/${team.number}`)
      : null;

  /*
     머리의 사실 줄. 팀원은 HeadFacts 가 맨 앞에 세우고, 여기서는 그 뒤의 것을 고른다.
     제출한 글은 언제 어떻게 냈는지를 먼저, 쓰는 중인 글은 마감과 남은 시간을 말한다.
  */
  const facts: HeadFact[] = [];
  if (!closed && report?.status === "submitted" && report.submittedAt) {
    const auto = isAutoSubmit(report, round);
    facts.push({
      // 자동 제출은 값이 그 사실을 말한다. 이름표까지 "자동 제출" 이면 두 번 읽는다.
      label: auto ? "제출" : submitWord(report, round),
      value: auto ? "마감 때 자동 제출" : koDateTime(report.submittedAt),
    });
  }
  facts.push({
    label: "마감",
    value: koDateTime(round.dueAt),
    note:
      !closed && report?.status !== "submitted" && phase === "writing"
        ? remainText(round.dueAt, now)
        : undefined,
  });
  if (sel) {
    facts.push({
      label: "선정",
      // 값의 칸은 가로로 늘어놓는 상자라, 한 덩어리로 묶지 않으면 글과 낱말 사이의 띄어쓰기가 사라진다.
      value: hasPrize(round) ? (
        <span>
          이 회차 뒤에 {sel} · <Accent>상금 예정</Accent>
        </span>
      ) : (
        `이 회차 뒤에 ${sel}`
      ),
    });
  }
  if (phase === "published" && views > 0) facts.push({ label: "읽음", value: `${views}명` });

  /*
     고칠 수 없는 사람에게는 그렇다고 말한다. 평가자와 운영진도 남의 팀 글은 읽기만
     한다 - 쓰는 화면과 읽는 화면의 조판이 같아서, 말해 주지 않으면 눌러 보게 된다.
  */
  const readOnly =
    closed || !report
      ? null
      : !mine
        ? {
            lead: "읽기 전용입니다.",
            rest: `글은 ${teamName(team)}만 고칠 수 있습니다.${
              phase === "review" ? " 마감 뒤에 고친 것은 버전 기록에 남습니다." : ""
            }`,
          }
        : phase === "published"
          ? { lead: "공개된 글입니다.", rest: "더는 고칠 수 없습니다." }
          : staffOnTeam
            ? {
                lead: "읽기 전용입니다.",
                rest: "운영진은 위클리 트래커를 쓰지 않습니다. 글은 팀원이 쓰고 냅니다.",
              }
            : null;

  const hasContent = !!report && (report.charCount ?? 0) > 0;
  // 쓰는 화면이 도장을 찍는 때와 같은 조건이다(Workspace). 팀 이름 줄이 도장 밑으로 들어가지 않게 한다.
  const stamped = canEdit && report?.status === "submitted" && !!report.submittedAt;

  return (
    <Frame
      title={`${round.number}회차 위클리 트래커`}
      kicker={<TeamKicker team={team} stamped={stamped} />}
      meta={<HeadFacts team={team} facts={facts} />}
      note={
        readOnly ? (
          <R.ReadOnly>
            <LockSimple size={14} weight="bold" aria-hidden />
            <span>
              <b>{readOnly.lead}</b> {readOnly.rest}
            </span>
          </R.ReadOnly>
        ) : null
      }
      back={link(`/members/demoday/tracker?round=${round.number}`)}
      backLabel={`${round.number}회차`}
      actions={
        report && !closed ? (
          <>
            {/* 공개된 뒤에 자기 팀 글을 여는 사람은 평가를 읽으러 온 것이다. 그 길이 가장 앞에 선다. */}
            {phase === "published" && (
              <FeedbackJump round={round} reportId={report.id} mine={mine} />
            )}
            {toReview && (
              <Link href={toReview} passHref legacyBehavior>
                <R.Jump $strong={isEvaluator}>
                  {isEvaluator ? "이 글 평가하기" : "평가 화면에서 보기"}
                  <ArrowRight size={15} weight="bold" />
                </R.Jump>
              </Link>
            )}
            <S.MetaButton
              ref={history.buttonRef}
              type="button"
              aria-expanded={history.open}
              // 열려 있을 때 다시 누르면 닫힌다. 목록 옆에 그대로 남아 있는 단추라서.
              onClick={() => (history.open ? history.close() : history.show())}
            >
              <ClockCounterClockwise size={17} />
              버전 기록
              {lateEdits > 0 && <em>마감 뒤 {lateEdits}번 고침</em>}
            </S.MetaButton>
          </>
        ) : null
      }
      // 목록이 오른쪽 끝에 서 있는 동안 글이 그만큼 물러난다.
      shifted={history.open && !!report && !closed}
    >
      {report && !closed && (
        <HistoryPanel
          state={history}
          reportId={report.id}
          round={round}
          season={data.season}
          people={data.people}
          mine={mine}
        />
      )}
      {report && !closed && history.viewing && (
        <HistoryView state={history} reportId={report.id} people={data.people} />
      )}

      {/*
        버전을 보는 동안 지금 글은 숨기기만 한다. 걷어내면 쓰는 화면의 연결이
        끊겨, 돌아왔을 때 함께 쓰던 사람의 커서와 쓰던 자리를 잃는다.
      */}
      <div hidden={!!report && !closed && history.viewing}>
        {closed ? (
          <>
            <Closed>
              <p>아직 열리지 않은 회차입니다</p>
              <h2>
                {prev ? opensText(prev.dueAt) : "곧 열립니다"}
              </h2>
              <p>
                {prev
                  ? `${prev.number}회차 마감이 지나면 열리고, ${koDateTime(round.dueAt)}까지 씁니다. `
                  : ""}
                한 주에 쓰는 글은 한 장입니다.
              </p>
              {openNow && openNow.id !== round.id && (
                <Link
                  href={link(
                    mine
                      ? `/members/demoday/tracker/${openNow.number}/${team.number}`
                      : `/members/demoday/tracker?round=${openNow.number}`,
                  )}
                  passHref
                  legacyBehavior
                >
                  <R.GoLink>
                    {mine ? `지금 쓰는 ${openNow.number}회차로` : `지금 쓰는 ${openNow.number}회차 보기`}
                    <ArrowRight size={17} weight="bold" />
                  </R.GoLink>
                </Link>
              )}
            </Closed>
            {/* 읽는 규칙은 그대로다. 열리기 전에 팀이 적어 둔 것이 있으면 팀에게는 보여준다. */}
            {mine && hasContent && report && (
              <>
                <S.Notice>
                  열리기 전에 적어 둔 내용입니다. 회차가 열리면{staffOnTeam ? " 팀원이" : ""} 이어서 고칠 수
                  있습니다.
                </S.Notice>
                <Reader content={report.content} />
              </>
            )}
            <S.DockSpace />
          </>
        ) : isLoading || report === undefined ? (
          <Skeleton />
        ) : report === null ? (
          <S.Notice>
            아직 볼 수 없는 글입니다. 평가가 끝나고 공개되면 모든 학회원에게 열립니다.
          </S.Notice>
        ) : canEdit ? (
          <Workspace
            report={report}
            round={round}
            viewer={data.viewer}
            swrKey={key as unknown[]}
            // 쓰는 화면에서는 팀 안의 메모다. 공개 전이라 팀만 주고받는다.
            footer={<Comments data={data} round={round} team={team} reportId={report.id} />}
          />
        ) : (
          <>
            {/* 자리 표시에서 글로 넘어갈 때 옅은 데서 나타난다. 댓글은 감싸지 않는다(고르는 칸의 목록이 그 안에 갇힌다). */}
            <R.Arrive>
              <Reader content={report.content} />
              {phase === "published" && <Feedback data={data} round={round} reportId={report.id} />}
            </R.Arrive>
            {/* 공개 전에는 팀만, 공개 뒤에는 모두가 본다. 누가 보는지는 구역 안에서 말한다. */}
            {(mine || phase === "published") && (
              <Comments data={data} round={round} team={team} reportId={report.id} />
            )}
            <S.DockSpace />
          </>
        )}
      </div>
      {/* 버전을 보는 동안에도 아래의 탭 바가 글 끝을 가리지 않게 자리를 둔다. */}
      {report && !closed && history.viewing && <S.DockSpace />}
    </Frame>
  );
}

TrackerPage.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

/*
 * 닫힌 회차의 자리. 쓰는 화면 대신 이것 하나가 선다. 무엇을 기다리는지(앞 회차의
 * 마감)를 가장 크게 적고, 지금 쓸 수 있는 회차로 가는 길을 바로 아래에 둔다.
 */
const Closed = styled.section`
  margin-bottom: 30px;
  padding: 30px 0 34px;
  border-top: 1px solid var(--line);

  > p:first-child {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ink-2);
  }
  > h2 {
    ${poster}
    margin-top: 8px;
    font-size: 27px;
    line-height: 1.22;
    letter-spacing: -0.04em;
    word-break: keep-all;
  }
  > p:not(:first-child) {
    max-width: 520px;
    margin-top: 12px;
    font-size: 15px;
    line-height: 1.7;
    color: var(--ink-3);
    word-break: keep-all;
  }
  > a {
    margin-top: 24px;
  }

  ${WIDE} {
    padding: 44px 0 48px;

    > h2 {
      font-size: 36px;
    }
  }
  ${NARROW} {
    > a {
      width: 100%;
    }
  }
`;

function Frame({
  title,
  kicker,
  meta,
  note,
  back,
  backLabel = "트래커",
  actions,
  shifted = false,
  children,
}: {
  title: string;
  /** 제목 위의 한 줄. 누구의 글인가(TeamKicker). */
  kicker?: React.ReactNode;
  /** 제목 아래의 사실 줄(HeadFacts). */
  meta?: React.ReactNode;
  /** 머리 아래의 한 줄(읽기 전용 안내). */
  note?: React.ReactNode;
  back: string;
  backLabel?: string;
  actions?: React.ReactNode;
  shifted?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Shift $on={shifted}>
    <S.Page>
      <Head>
        <title>{`${title} | NEXT`}</title>
      </Head>
      <Link href={back} passHref legacyBehavior>
        <S.Back>
          <ArrowLeft size={16} weight="bold" />
          {backLabel}
        </S.Back>
      </Link>
      <S.Head>
        {kicker}
        <S.Title>{title}</S.Title>
        {meta}
        {note}
        {actions && <S.MetaActions>{actions}</S.MetaActions>}
      </S.Head>
      {children ?? <Skeleton />}
    </S.Page>
    </Shift>
  );
}

/** 글줄 모양의 자리 표시. 다섯 항목의 굵은 줄까지 실제와 같은 자리에 둔다. */
function Skeleton() {
  return (
    <div aria-busy="true">
      {[0, 1, 2].map((i) => (
        <S.Section key={i}>
          <Line $w="210px" $h={20} />
          <S.Sheet style={{ marginTop: 20 }}>
            <Line $w="94%" $h={15} />
            <Line $w="78%" $h={15} style={{ marginTop: 13 }} />
            <Line $w="52%" $h={15} style={{ marginTop: 13 }} />
          </S.Sheet>
        </S.Section>
      ))}
    </div>
  );
}
