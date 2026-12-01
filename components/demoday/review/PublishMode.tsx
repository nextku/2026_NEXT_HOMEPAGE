import React, { useEffect, useState } from "react";
import { useSWRConfig } from "swr";

import Segmented from "components/demoday/ui/Segmented";
import { useDemoday } from "lib/demoday/context";
import type { Overview, Round } from "lib/demoday/types";
import * as S from "styles/demoday/review";

/**
 * 공개 방식.
 *
 * 평가 화면의 공개 면과 운영 화면이 같은 것을 쓴다. 운영진만 바꾸고, 다른 사람에게는
 * 지금 값과 그 뜻만 보인다.
 */
export default function PublishMode({ data, round }: { data: Overview; round: Round }) {
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 누른 값. 다시 읽어 온 자료가 따라올 때까지 이것으로 보여준다(누른 칸이 되돌아가 보이지 않게).
  const [held, setHeld] = useState<Round["publishMode"] | null>(null);
  const mode = held ?? round.publishMode;
  useEffect(() => {
    if (held && held === round.publishMode) setHeld(null);
  }, [held, round.publishMode]);

  const change = async (next: Round["publishMode"]) => {
    if (next === mode) return;
    setBusy(true);
    setError("");
    setHeld(next);
    try {
      await store.setPublishMode(round.id, next);
      await mutate("dd/overview");
    } catch (e) {
      setHeld(null);
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const text =
    mode === "auto"
      ? `마지막 평가가 끝나는 순간 ${data.teams.length}팀의 글과 평가가 저절로 공개됩니다.`
      : "평가가 끝난 뒤 운영진이나 평가자가 직접 공개합니다.";

  if (!data.viewer.isAdmin || round.publishedAt) {
    return (
      <S.Option>
        <div>
          <b>{mode === "auto" ? "자동 공개" : "직접 공개"}</b>
          <p>{round.publishedAt ? "공개된 회차입니다." : text}</p>
        </div>
      </S.Option>
    );
  }

  return (
    <>
      <S.Option>
        <div>
          <b>공개 방식</b>
          <p>{text}</p>
        </div>
        <Segmented
          label={`${round.number}회차 공개 방식`}
          value={mode}
          disabled={busy}
          options={[
            { value: "manual", label: "직접 공개" },
            { value: "auto", label: "자동 공개" },
          ]}
          onChange={(next) => void change(next)}
        />
      </S.Option>
      {error && <S.Bad role="alert">{error}</S.Bad>}
    </>
  );
}
