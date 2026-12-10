import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import Link from "next/link";
import React, { useId, useState } from "react";

import { hasPrize, selectionName } from "lib/demoday/labels";
import { dotDate, koDate, opensText, phaseOf, remainText } from "lib/demoday/time";
import type { Round, Season } from "lib/demoday/types";
import * as S from "styles/demoday/rounds";
import { Accent } from "styles/demoday/shell";

/**
 * 회차 일정.
 *
 * 트래커 목록의 옆에 서는 참고 정보다. 사용자가 알고 싶은 것은 "다음 위클리가
 * 언제인가" 이지 여섯 회차 가운데 하나를 고르는 일이 아니다. 그래서 탭이 아니라
 * 날짜가 적힌 목록이다.
 *
 * 줄은 세 가지다.
 *   지난 회차(평가 중 · 공개됨)   눌러서 간다. 결과와 내 글이 거기 있다
 *   이번 주                        눌러서 간다(기본 화면)
 *   아직 열리지 않은 회차           누를 수 없다. 언제 마감이고 언제 열리는지만 말한다
 *
 * 회차는 앞 회차의 마감이 지나야 열린다. 평가가 끝났는지와는 상관없다.
 */

type Props = {
  season: Season;
  rounds: Round[];
  now: Date;
  /** 지금 화면에 펼쳐 놓은 회차. */
  viewing: Round;
  hrefOf: (round: Round) => string;
};

export default function RoundRail({ season, rounds, now, viewing, hrefOf }: Props) {
  const laterId = useId();
  const [open, setOpen] = useState(false);

  const sorted = rounds.slice().sort((a, b) => a.number - b.number);
  const reachable = sorted.filter((r) => phaseOf(r, sorted, now) !== "upcoming");
  const later = sorted.filter((r) => phaseOf(r, sorted, now) === "upcoming");

  const row = (r: Round) => {
    const phase = phaseOf(r, sorted, now);
    const sel = selectionName(r);
    const prev = sorted.find((x) => x.number === r.number - 1);
    const note =
      phase === "published"
        ? "결과 공개"
        : phase === "review"
          ? "평가 중"
          : phase === "writing"
            ? `이번 주 · ${remainText(r.dueAt, now)}`
            : prev
              ? opensText(prev.dueAt)
              : "";
    const body = (
      <>
        <S.RailDate>{dotDate(r.dueAt)}</S.RailDate>
        <S.RailText>
          <b>{r.number}회차</b>
          {sel}
          {hasPrize(r) && (
            <>
              {" · "}
              <Accent>상금</Accent>
            </>
          )}
          <small>{note}</small>
        </S.RailText>
      </>
    );

    if (phase === "upcoming") {
      return (
        <li key={r.id}>
          <S.RailItem as="div" $tone="closed">
            {body}
          </S.RailItem>
        </li>
      );
    }
    const on = r.id === viewing.id;
    return (
      <li key={r.id}>
        <Link href={hrefOf(r)} passHref legacyBehavior scroll={false}>
          <S.RailItem $tone={on ? "on" : "open"} aria-current={on ? "page" : undefined}>
            {body}
          </S.RailItem>
        </Link>
      </li>
    );
  };

  const next = later[0];

  return (
    <S.Rail aria-label="회차 일정">
      <S.RailHead>
        일정 <span>금요일 밤 12시 마감</span>
      </S.RailHead>
      <S.RailList>{reachable.map(row)}</S.RailList>

      {/* 좁은 화면에서만 보이는 한 줄. 남은 회차를 접어 두고 다음 것만 말한다. */}
      {next && (
        <S.LaterToggle
          type="button"
          aria-expanded={open}
          aria-controls={laterId}
          onClick={() => setOpen((v) => !v)}
        >
          <span>
            남은 회차 {later.length}개 · 다음 {next.number}회차는 {koDate(next.dueAt)} 마감
          </span>
          <CaretDown size={15} weight="bold" aria-hidden />
        </S.LaterToggle>
      )}

      <S.Later id={laterId} data-open={open || !next ? "" : undefined}>
        <S.RailList>
          {later.map(row)}
          <li>
            <S.RailItem as="div" $tone="closed">
              <S.RailDate>{dotDate(season.eventAt)}</S.RailDate>
              <S.RailText>
                <b>데모데이</b>
                <small>{season.venue ?? "장소 추후 안내"}</small>
              </S.RailText>
            </S.RailItem>
          </li>
        </S.RailList>
      </S.Later>
    </S.Rail>
  );
}
