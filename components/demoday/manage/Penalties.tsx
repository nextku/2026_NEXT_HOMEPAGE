import Link from "next/link";
import React, { useState } from "react";
import { useSWRConfig } from "swr";

import { useDemoday, useLink } from "lib/demoday/context";
import { teamName } from "lib/demoday/labels";
import { fmtPenalty, penaltyOf } from "lib/demoday/review";
import type { Overview, ReportBrief, Round, Team } from "lib/demoday/types";
import * as S from "styles/demoday/manage";
import * as R from "styles/demoday/review";

import { useHeld } from "./useHeld";

/**
 * 감점.
 *
 * 지금 점수가 빠지는 글을 모아 보여준다. 감점은 자동이라 사정을 모른다 - 서버가
 * 멈췄던 밤, 미리 말해 둔 결석 같은 것은 운영진이 보고 빼 준다.
 *
 * 공개된 회차는 여기서 바꾸지 않는다. 이미 모두가 본 점수가 뒤에서 달라지면
 * 무엇을 믿어야 할지 알 수 없다.
 */
export default function Penalties({ data }: { data: Overview }) {
  const { teams, rounds, board, season } = data;

  const rows = board
    .map((brief) => ({
      brief,
      team: teams.find((t) => t.id === brief.teamId),
      round: rounds.find((r) => r.id === brief.roundId),
      pen: penaltyOf(brief, season),
    }))
    .filter(
      (x): x is typeof x & { team: Team; round: Round } =>
        !!x.team && !!x.round && x.brief.status === "submitted" && x.pen.late + x.pen.edits > 0,
    )
    // 아직 바꿀 수 있는 것(공개 전)이 먼저다. 공개된 회차의 것은 기록으로 아래에 남는다.
    .sort(
      (a, b) =>
        Number(!!a.round.publishedAt) - Number(!!b.round.publishedAt) ||
        a.round.number - b.round.number ||
        a.team.number - b.team.number,
    );

  const open = rows.filter((x) => !x.round.publishedAt);
  const live = open.filter((x) => !x.pen.waived).length;

  return (
    <S.Section id="penalties" aria-labelledby="h-penalties">
      <S.Head id="h-penalties">
        감점{" "}
        <span>
          {rows.length === 0
            ? "지각 제출과 마감 뒤 수정이 자동으로 잡힙니다"
            : open.length === 0
              ? "공개 전인 회차에는 감점이 없습니다"
              : `공개 전 ${open.length}개 가운데 ${live}개가 점수에서 빠집니다`}
        </span>
      </S.Head>

      {rows.length === 0 ? (
        <S.Empty>지금 감점되는 글이 없습니다.</S.Empty>
      ) : (
        rows.map((x) => <Item key={x.brief.id} brief={x.brief} team={x.team} round={x.round} pen={x.pen} />)
      )}
      <S.Note>사정이 있는 글은 감점을 뺄 수 있습니다. 빼거나 되돌린 것은 점수에 바로 반영됩니다.</S.Note>
    </S.Section>
  );
}

function Item({
  brief,
  team,
  round,
  pen,
}: {
  brief: ReportBrief;
  team: Team;
  round: Round;
  pen: ReturnType<typeof penaltyOf>;
}) {
  const link = useLink();
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 누르는 즉시 바뀐 것으로 보여주고, 다시 읽어 온 값이 따라올 때까지 쥐고 있는다.
  const [waived, hold, release] = useHeld(pen.waived);

  const toggle = async () => {
    const next = !waived;
    setBusy(true);
    setError("");
    hold(next);
    try {
      await store.waivePenalty(brief.id, next);
      await mutate("dd/overview");
      void mutate(["dd/scores", round.id]);
    } catch (e) {
      release();
      setError(e instanceof Error ? e.message : "감점을 바꾸지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const amount = `−${fmtPenalty(pen.late + pen.edits)}`;
  const reasons = [
    pen.late > 0 ? "지각 제출" : "",
    pen.edits > 0 ? `마감 뒤 ${brief.lateEdits}번 고침` : "",
  ].filter(Boolean);

  return (
    <>
      {/* 공개된 회차의 줄은 한 단계 가라앉힌다. 더는 바꿀 수 없는 기록이다. */}
      <S.Row data-dim={round.publishedAt ? "" : undefined}>
        <S.RoundNo>
          {round.number}
          <small>회</small>
        </S.RoundNo>
        <S.Text>
          <b>
            <Link href={link(`/members/demoday/review/${round.number}/${team.number}`)}>
              {teamName(team)}
            </Link>
          </b>
          <small>
            {reasons.join(" · ")}
            {waived ? " · 감점을 뺐습니다" : ""}
          </small>
        </S.Text>
        <S.Side>
          <R.Num $dim={waived} aria-label={waived ? `감점 ${amount}, 빼 줌` : `감점 ${amount}`}>
            {waived ? <s>{amount}</s> : amount}
          </R.Num>
          {round.publishedAt ? (
            <small style={{ fontSize: 13, color: "var(--ink-3)" }}>공개됨</small>
          ) : (
            <S.Act type="button" disabled={busy} onClick={toggle}>
              {waived ? "되돌리기" : "감점 빼기"}
            </S.Act>
          )}
        </S.Side>
      </S.Row>
      {error && (
        <S.Bad role="alert" style={{ padding: "8px 0" }}>
          {error}
        </S.Bad>
      )}
    </>
  );
}
