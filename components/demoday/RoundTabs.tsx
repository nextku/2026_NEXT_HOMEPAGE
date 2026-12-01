import Link from "next/link";
import React from "react";
import styled from "styled-components";

import { dotDate } from "lib/demoday/time";
import type { Round } from "lib/demoday/types";
import { EASE, WIDE, posterLatin } from "styles/demoday/base";

/**
 * 회차 탭.
 *
 * 트래커 목록과 평가 목록이 같은 탭을 쓴다. 날짜가 이름표이고, 고른 회차는
 * 잉크 면이 된다. 좁은 화면에서는 가로로 넘긴다.
 */
export default function RoundTabs({
  rounds,
  current,
  hrefOf,
}: {
  rounds: Round[];
  current: Round;
  hrefOf: (round: Round) => string;
}) {
  return (
    <Tabs role="tablist" aria-label="회차">
      {rounds.map((r) => (
        <Link key={r.id} href={hrefOf(r)} passHref legacyBehavior shallow>
          <Tab role="tab" aria-selected={r.id === current.id} $on={r.id === current.id}>
            <b>{dotDate(r.dueAt)}</b>
            {r.number}회
          </Tab>
        </Link>
      ))}
    </Tabs>
  );
}

const Tabs = styled.div`
  display: flex;
  gap: 6px;
  margin: 0 -22px;
  padding: 0 22px;
  overflow-x: auto;
  scrollbar-width: none;

  ${WIDE} {
    margin: 0;
    padding: 0;
  }
`;

const Tab = styled.a<{ $on: boolean }>`
  flex: none;
  display: grid;
  gap: 1px;
  min-width: 84px;
  padding: 11px 16px 10px;
  border-radius: 18px;
  font-size: 13px;
  font-weight: 600;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
  transition: transform 120ms ${EASE};

  b {
    ${posterLatin}
    font-variation-settings: "wdth" 75;
    font-weight: 700;
    font-size: 21px;
    line-height: 1.1;
    color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  }
  &:active {
    transform: scale(0.97);
  }

  @supports (corner-shape: squircle) {
    corner-shape: squircle;
    border-radius: 25px;
  }
`;
