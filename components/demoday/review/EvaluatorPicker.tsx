import React, { useState } from "react";
import { useSWRConfig } from "swr";

import { useDemoday } from "lib/demoday/context";
import type { Overview, Round } from "lib/demoday/types";
import * as S from "styles/demoday/review";

/**
 * 평가자를 고르는 자리.
 *
 * 평가 화면과 운영 화면이 같은 것을 쓴다. 처음에는 운영 화면에서 "바꾸기" 를 누르면
 * 평가 화면으로 넘어가 거기서 다시 "바꾸기" 를 눌러야 했다. 같은 값을 두 화면에서
 * 다르게 다루면 헷갈리지만, 같은 부품을 두 곳에 놓는 것은 헷갈리지 않는다.
 *
 * 이름 하나가 누르는 칸 하나다. 누른 대로 바로 저장하지 않고 "저장" 을 한 번
 * 누르게 한다 - 평가자가 바뀌면 그 사람들의 할 일이 바뀌는데, 잘못 누른 칸
 * 하나로 그렇게 되면 안 된다.
 */
type Props = {
  data: Overview;
  round: Round;
  onClose: () => void;
};

export default function EvaluatorPicker({ data, round, onClose }: Props) {
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const { people, teams, rounds } = data;
  const [draft, setDraft] = useState<string[]>(round.evaluatorIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 운영진을 먼저, 이미 평가자인 사람은 운영진이 아니어도 목록에 남긴다.
  const candidates = Object.values(people)
    .filter((p) => p.staff || round.evaluatorIds.includes(p.id))
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));

  const teamOf = (id: string) => teams.find((t) => t.members.some((m) => m.profileId === id));

  /*
     앞 회차와 같게. 여섯 회차를 처음 채울 때 같은 사람들을 여섯 번 고르지 않게 한다.
     가장 가까운 앞 회차 가운데 평가자가 있는 것을 따른다.
  */
  const source = rounds
    .filter((r) => r.number < round.number && r.evaluatorIds.length > 0)
    .sort((a, b) => b.number - a.number)[0];
  const same = (a: string[], b: string[]) =>
    a.length === b.length && a.every((id) => b.includes(id));

  const unchanged = same(draft, round.evaluatorIds);

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await store.setEvaluators(round.id, draft);
      await mutate("dd/overview");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <S.Picker>
      <S.Chips role="group" aria-label={`${round.number}회차 평가자 고르기`}>
        {candidates.map((p) => {
          const on = draft.includes(p.id);
          const team = teamOf(p.id);
          return (
            <S.Chip
              key={p.id}
              type="button"
              aria-pressed={on}
              $on={on}
              onClick={() =>
                setDraft((list) => (on ? list.filter((id) => id !== p.id) : [...list, p.id]))
              }
            >
              {p.name}
              {/* 팀에 속한 사람은 자기 팀 글을 평가하지 않는다. 고를 때 보여야 한다. */}
              {team && <small>팀 {team.number}</small>}
            </S.Chip>
          );
        })}
      </S.Chips>
      {candidates.length === 0 && <S.Hint>가입을 마친 운영진이 아직 없습니다.</S.Hint>}
      <S.Hint>
        가입을 마친 운영진만 보입니다. 팀이 적힌 사람은 자기 팀 글을 평가하지 않습니다.
      </S.Hint>
      {error && <S.Bad role="alert">{error}</S.Bad>}
      <S.Actions>
        {source && !same(draft, source.evaluatorIds) && (
          <S.TextButton
            type="button"
            disabled={busy}
            style={{ marginRight: "auto" }}
            onClick={() => setDraft(source.evaluatorIds)}
          >
            {source.number}회차와 같게
          </S.TextButton>
        )}
        <S.Plain type="button" disabled={busy} onClick={onClose}>
          취소
        </S.Plain>
        <S.Go type="button" disabled={busy || unchanged} onClick={save}>
          {busy
            ? "저장하는 중…"
            : draft.length === 0
              ? unchanged
                ? "저장"
                : "평가자 없이 저장"
              : `${draft.length}명으로 저장`}
        </S.Go>
      </S.Actions>
    </S.Picker>
  );
}
