import React, { useState } from "react";
import styled from "styled-components";

import { GENERATIONS } from "constants/member";
import * as U from "styles/members/ui";

/**
 * 기수 고르기.
 *
 * 가입하는 사람은 거의 다 최근 기수다. 열다섯 개를 다 펼치면 세 줄을 차지하고
 * 그 가운데 열 개는 대부분의 사람에게 쓸모가 없다. 최근 다섯 기수만 먼저 보이고,
 * 나머지는 "이전 기수" 를 눌러 펼친다. 이미 이전 기수를 고른 사람(다시 쓰는
 * 신청서)은 처음부터 펼쳐져 있다.
 *
 * 브라우저의 select 를 쓰지 않는다. 한 번 눌러 끝나야 하고, 고를 수 있는 것이
 * 눈에 보여야 한다.
 */
const RECENT = 5;

export default function GenerationPick({
  value,
  onChange,
  labelledBy,
  disabled,
}: {
  /** "" 이거나 "15". */
  value: string;
  onChange: (value: string) => void;
  labelledBy: string;
  disabled?: boolean;
}) {
  const older = !!value && !GENERATIONS.slice(0, RECENT).includes(Number(value));
  const [all, setAll] = useState(older);
  const shown = all || older ? GENERATIONS : GENERATIONS.slice(0, RECENT);

  return (
    <Row role="radiogroup" aria-labelledby={labelledBy}>
      {shown.map((g) => {
        const on = value === String(g);
        return (
          <U.Chip
            key={g}
            type="button"
            role="radio"
            aria-checked={on}
            $on={on}
            disabled={disabled}
            onClick={() => onChange(String(g))}
          >
            {g}기
          </U.Chip>
        );
      })}
      {!all && !older && (
        <More type="button" disabled={disabled} aria-expanded={false} onClick={() => setAll(true)}>
          이전 기수
        </More>
      )}
    </Row>
  );
}

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

/* 고르는 것이 아니라 펼치는 것이다. 알약과 같은 높이지만 면이 없다. */
const More = styled(U.Quiet)`
  height: 40px;
  margin-left: 2px;
  padding: 0 10px;
`;
