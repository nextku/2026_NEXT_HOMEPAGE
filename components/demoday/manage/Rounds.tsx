import React, { useCallback, useEffect, useState } from "react";
import { useSWRConfig } from "swr";

import { PersonNames } from "components/demoday/people/PersonChip";
import EvaluatorPicker from "components/demoday/review/EvaluatorPicker";
import PublishMode from "components/demoday/review/PublishMode";
import { useDemoday, useNow } from "lib/demoday/context";
import { selectionName } from "lib/demoday/labels";
import { koDate, koDateTime, phaseOf, remainText } from "lib/demoday/time";
import type { Overview, Round } from "lib/demoday/types";
import * as S from "styles/demoday/manage";

import DueEditor from "./DueEditor";

const sameInstant = (a: string, b: string) => new Date(a).getTime() === new Date(b).getTime();

/** 열려 있는 손잡이. 한 번에 하나만 연다. */
export type RoundEdit = { id: string; kind: "due" | "judges" } | null;

/**
 * 회차.
 *
 * 한 회차에 대해 운영진이 정하는 것은 셋이다: 언제 마감하는가, 누가 평가하는가,
 * 어떻게 공개하는가. 처음에는 "회차 일정" 과 "평가와 공개" 가 여섯 줄짜리 표
 * 두 개로 따로 있어서, 한 회차를 보려면 두 표를 오르내려야 했다. 평가자를 바꾸는
 * 것은 평가 화면으로 넘어가서 해야 했다. 지금은 회차 하나가 한 덩어리이고, 바꾸는
 * 것도 그 자리에서 한다.
 *
 * 공개된 회차는 옮기지 않는다 - 지각과 감점이 이미 그 마감을 기준으로 매겨져
 * 공개됐다. 그런 줄은 한 단계 가라앉혀 둔다.
 */
export default function Rounds({
  data,
  editing,
  setEditing,
}: {
  data: Overview;
  editing: RoundEdit;
  setEditing: (edit: RoundEdit) => void;
}) {
  const now = useNow();
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();

  /*
     방금 옮긴 마감. 다시 읽어 온 자료가 따라올 때까지 옮긴 값으로 보여준다
     (왜 필요한지는 useHeld 의 설명 참고). 줄마다 따로 쥐지 않고 여기서 한꺼번에
     쥔다 - 한 회차의 마감이 옆 회차의 상태("쓰는 중" 인지)를 정하기 때문이다.
  */
  const [moved, setMoved] = useState<Record<string, string>>({});
  const drop = useCallback((id: string) => {
    setMoved((m) => {
      if (!(id in m)) return m;
      const next = { ...m };
      delete next[id];
      return next;
    });
  }, []);
  useEffect(() => {
    // 서버는 같은 순간을 다른 꼴(UTC)로 돌려주므로 글자가 아니라 순간으로 견준다.
    for (const r of data.rounds) {
      if (moved[r.id] && sameInstant(moved[r.id], r.dueAt)) drop(r.id);
    }
  }, [data.rounds, moved, drop]);

  const rounds = data.rounds
    .slice()
    .sort((a, b) => a.number - b.number)
    .map((r) => (moved[r.id] ? { ...r, dueAt: moved[r.id] } : r));

  const move = async (round: Round, dueAt: string) => {
    await store.updateRound(round.id, { dueAt });
    setMoved((m) => ({ ...m, [round.id]: dueAt }));
    // 끝내 따라오지 않으면 읽어 온 값을 믿는다.
    window.setTimeout(() => drop(round.id), 4000);
    // 저장은 이미 됐다. 다시 읽기가 실패해도 옮긴 값을 보여주고 닫는다.
    await mutate("dd/overview").catch(() => undefined);
    setEditing(null);
  };

  const unset = rounds.filter((r) => !r.publishedAt && r.evaluatorIds.length === 0).length;

  return (
    <S.Section id="rounds" aria-labelledby="h-rounds">
      <S.Head id="h-rounds">
        회차{" "}
        <span>
          {unset > 0
            ? `평가자를 정하지 않은 회차가 ${unset}개 있습니다`
            : "마감은 모두 한국 시각입니다"}
        </span>
      </S.Head>

      {rounds.map((round, i) => {
        const phase = phaseOf(round, rounds, now);
        const sel = selectionName(round);
        const published = phase === "published";
        const state = published
          ? `${koDate(round.publishedAt as string)} 공개됨`
          : phase === "review"
            ? "마감됨 · 평가 중"
            : phase === "writing"
              ? `쓰는 중 · ${remainText(round.dueAt, now)}`
              : "앞 회차 마감 뒤에 열립니다";
        const dueOpen = editing?.id === round.id && editing.kind === "due";
        const judgesOpen = editing?.id === round.id && editing.kind === "judges";
        const hasJudges = round.evaluatorIds.length > 0;

        return (
          <React.Fragment key={round.id}>
            {/*
              올라오는 것은 줄뿐이다. 아래의 손잡이(달력, 평가자 고르기)는 이 덩어리
              밖에 둔다 - 움직임이 걸린 덩어리 안에서는 시각 목록의 시트가 화면이 아니라
              그 덩어리를 기준으로 잡힌다.
            */}
            <S.RoundRows $i={i} $dim={published} id={`round-${round.number}`}>
              <S.Row>
                <S.RoundNo>
                  {round.number}
                  <small>회</small>
                </S.RoundNo>
                <S.Text>
                  <b>{koDateTime(round.dueAt)}</b>
                  <small>
                    {state}
                    {sel ? ` · 이 회차 뒤에 ${sel}` : ""}
                  </small>
                </S.Text>
                {!published && (
                  <S.Act
                    type="button"
                    aria-expanded={dueOpen}
                    aria-label={`${round.number}회차 마감 옮기기`}
                    onClick={() => setEditing(dueOpen ? null : { id: round.id, kind: "due" })}
                  >
                    {dueOpen ? "닫기" : "마감 옮기기"}
                  </S.Act>
                )}
              </S.Row>
              <S.SubRow>
                <span>평가</span>
                <S.Text>
                  <b className={hasJudges ? undefined : "unset"}>
                    {hasJudges ? (
                      <PersonNames ids={round.evaluatorIds} />
                    ) : (
                      "평가자를 정하지 않았습니다"
                    )}
                  </b>
                  <small>{round.publishMode === "auto" ? "자동 공개" : "직접 공개"}</small>
                </S.Text>
                {!published && (
                  <S.Act
                    type="button"
                    aria-expanded={judgesOpen}
                    aria-label={`${round.number}회차 평가자와 공개 방식 바꾸기`}
                    onClick={() => setEditing(judgesOpen ? null : { id: round.id, kind: "judges" })}
                  >
                    {judgesOpen ? "닫기" : hasJudges ? "바꾸기" : "정하기"}
                  </S.Act>
                )}
              </S.SubRow>
            </S.RoundRows>

            {dueOpen && (
              <DueEditor
                round={round}
                rounds={rounds}
                remindHours={data.season.remindHours}
                now={now}
                onCancel={() => setEditing(null)}
                onSave={(dueAt) => move(round, dueAt)}
              />
            )}
            {judgesOpen && (
              <S.Inline>
                <EvaluatorPicker data={data} round={round} onClose={() => setEditing(null)} />
                <PublishMode data={data} round={round} />
              </S.Inline>
            )}
          </React.Fragment>
        );
      })}
      <S.Note>
        마감을 옮기면 그 회차의 알림 메일도 같이 옮겨집니다. 공개된 회차는 바꿀 수 없습니다.
      </S.Note>
    </S.Section>
  );
}
