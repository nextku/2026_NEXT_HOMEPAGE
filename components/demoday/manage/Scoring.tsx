import React from "react";

import Segmented from "components/demoday/ui/Segmented";
import Switch from "components/demoday/ui/Switch";
import type { Overview } from "lib/demoday/types";
import * as S from "styles/demoday/manage";

import { useSeasonPatch } from "./useSeasonPatch";

/** 감점으로 고를 수 있는 값. 4점 만점에서 빼는 점수다. */
const STEPS = [
  { value: 0, label: "없음" },
  { value: 0.25, label: "0.25" },
  { value: 0.5, label: "0.5" },
  { value: 1, label: "1" },
];

/**
 * 점수 규칙.
 *
 * 자동 감점 두 가지와, 공개 뒤에 점수를 학회원에게 보여줄지를 정한다. 감점은
 * 글 하나에 한 번씩만 빠진다 - 고친 횟수만큼 빼면 오타를 세 번 고친 팀이 내용을
 * 갈아엎은 팀보다 더 깎인다.
 */
export default function Scoring({ data }: { data: Overview }) {
  const { value, save, errors, saving } = useSeasonPatch(data.season);

  return (
    <S.Section id="scoring" aria-labelledby="h-scoring">
      <S.Head id="h-scoring">
        점수 규칙 <span>바꾸면 아직 공개하지 않은 회차의 점수부터 달라집니다</span>
      </S.Head>

      <S.SettingWide>
        <div>
          <h3>지각 제출 감점</h3>
          <p>
            마감까지 쓴 글이 없어 마감 뒤에 낸 글의 점수에서 한 번 뺍니다. 4점 만점 기준입니다.
            마감 때 쓰던 글은 자동으로 제출되므로 지각이 아닙니다.
          </p>
        </div>
        <div>
          <Segmented
            label="지각 제출 감점"
            value={value("latePenalty")}
            options={STEPS}
            disabled={saving("latePenalty")}
            onChange={(v) => {
              if (v !== value("latePenalty")) void save("latePenalty", v);
            }}
          />
        </div>
        {errors.latePenalty && <S.Bad role="alert">{errors.latePenalty}</S.Bad>}
      </S.SettingWide>

      <S.SettingWide>
        <div>
          <h3>마감 뒤 수정 감점</h3>
          <p>
            마감 뒤에 고친 글의 점수에서 한 번 뺍니다. 몇 번을 고쳐도 한 번입니다. 오탈자처럼
            내용이 달라지지 않는 수정은 아래 감점 항목에서 빼 줄 수 있습니다.
          </p>
        </div>
        <div>
          <Segmented
            label="마감 뒤 수정 감점"
            value={value("lateEditPenalty")}
            options={STEPS}
            disabled={saving("lateEditPenalty")}
            onChange={(v) => {
              if (v !== value("lateEditPenalty")) void save("lateEditPenalty", v);
            }}
          />
        </div>
        {errors.lateEditPenalty && <S.Bad role="alert">{errors.lateEditPenalty}</S.Bad>}
      </S.SettingWide>

      <S.Setting>
        <div>
          <h3>점수 공개</h3>
          <p>
            {value("showRanking")
              ? "공개 뒤에 팀별 점수를 모든 학회원에게 보여줍니다."
              : "팀별 점수는 운영진과 평가자만 봅니다. 평가 글과 선정 팀은 그대로 공개됩니다."}
          </p>
        </div>
        <Switch
          label="공개 뒤에 팀별 점수를 학회원에게 보여주기"
          checked={value("showRanking")}
          disabled={saving("showRanking")}
          onChange={(on) => void save("showRanking", on)}
        />
        {errors.showRanking && <S.Bad role="alert">{errors.showRanking}</S.Bad>}
      </S.Setting>
    </S.Section>
  );
}
