import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { useLink, useNow } from "lib/demoday/context";
import { daysUntil, dday, dotDate, koDate, koDateTime, phaseOf } from "lib/demoday/time";
import type { Round, Season } from "lib/demoday/types";
import * as S from "styles/demoday/hub";

/**
 * 표지.
 *
 * 주황 색면 하나에 검정 글자만 올린다(DESIGN.md 4). 아래의 눈금자는 장식이
 * 아니라 일정표다 - 준비 기간의 하루가 눈금 하나이고, 마감일은 긴 눈금,
 * 오늘은 굵은 눈금이다. 남은 날을 숫자로 읽고, 눈금으로 얼마나 왔는지 본다.
 *
 * 눈금 위의 날짜는 갈 수 있는 회차만 링크다. 아직 열리지 않은 회차는 글자일
 * 뿐이다 - 눌러서 "아직 열리지 않았습니다" 를 만나게 하지 않는다.
 *
 * 마우스로 눈금을 짚으면 바늘이 따라오며 그날을 말한다. 혼자 도는 움직임은 없다.
 */

const PLAYED = "dd-cover-played";

export default function Cover({ season, rounds }: { season: Season; rounds: Round[] }) {
  const now = useNow(60000);
  const link = useLink();
  const ticks = useRef<HTMLDivElement>(null);
  /** 짚고 있는 날(시작일부터 몇째 날)과 그 자리(px). */
  const [probe, setProbe] = useState<{ day: number; x: number } | null>(null);

  /*
   * 들어와서 처음 한 번만 움직인다. 탭을 오갈 때마다 숫자가 다시 올라오면
   * 세 번째부터는 거슬린다.
   */
  const [play, setPlay] = useState(false);
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(PLAYED)) return;
      window.sessionStorage.setItem(PLAYED, "1");
    } catch {
      /* 저장소를 못 쓰면 매번 움직인다. 그 편이 안 움직이는 것보다 낫다. */
    }
    setPlay(true);
  }, []);

  const { total, today, marks } = useMemo(() => {
    const start = new Date(season.startAt);
    const index = (iso: string) => daysUntil(iso, start);
    return {
      total: index(season.eventAt) + 1,
      today: index(now.toISOString()),
      marks: rounds
        .slice()
        .sort((a, b) => a.number - b.number)
        .map((r) => ({ round: r, at: index(r.dueAt) })),
    };
    // 날짜가 바뀔 때만 다시 계산하면 된다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season.startAt, season.eventAt, rounds, now.toDateString()]);

  const left = (i: number) => `${(Math.min(Math.max(i, 0), total - 1) / (total - 1)) * 100}%`;
  const count = dday(season.eventAt, now);
  const nextDue = marks.find((m) => m.at >= today);

  const onMove = (e: React.PointerEvent) => {
    // 손가락으로는 짚지 않는다. 좁은 화면의 눈금은 보는 것이다.
    if (e.pointerType !== "mouse" || !ticks.current) return;
    const rect = ticks.current.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const day = Math.round(ratio * (total - 1));
    setProbe((p) => (p?.day === day ? p : { day, x: (day / (total - 1)) * rect.width }));
  };

  const probeText = (day: number) => {
    const mark = marks.find((m) => m.at === day);
    if (day === total - 1) return "데모데이";
    if (mark) return `${mark.round.number}회차 마감`;
    if (day === today) return "오늘";
    return day > today ? `데모데이까지 ${total - 1 - day}일` : "";
  };
  // "12. 09" 는 굵게, 요일과 무슨 날인지는 그 옆에 작게.
  const probeDay = (day: number) => {
    const iso = new Date(new Date(season.startAt).getTime() + day * 86_400_000).toISOString();
    const weekday = koDate(iso).match(/\((.)\)/)?.[1] ?? "";
    return { date: dotDate(iso), rest: [weekday && `${weekday}요일`, probeText(day)].filter(Boolean).join(" · ") };
  };

  return (
    <S.CoverWrap aria-label={`${season.title} 개요`}>
      <S.Field>
        <S.Facts>
          <div>
            <dt>행사</dt>
            <dd>{season.title}</dd>
          </div>
          <div>
            <dt>일시</dt>
            <dd>{koDateTime(season.eventAt)}</dd>
          </div>
          <div>
            <dt>장소</dt>
            <dd>{season.venue ?? "추후 안내"}</dd>
          </div>
        </S.Facts>

        <S.Big $play={play}>
          <S.Ko>출항</S.Ko>
          <S.Dd $chars={count.length} aria-label={`행사까지 ${count}`}>
            {count}
          </S.Dd>
        </S.Big>

        <S.Ruler onPointerMove={onMove} onPointerLeave={() => setProbe(null)}>
          <S.Marks data-quiet={probe ? "" : undefined}>
            {marks.map(({ round, at }) => {
              const body = (
                <>
                  <b>{dotDate(round.dueAt)}</b>
                  <span>{round.number}회</span>
                </>
              );
              const dim = round.id !== nextDue?.round.id;
              // 앞 회차 마감이 지나야 열린다. 그 전에는 갈 곳이 아니다.
              if (phaseOf(round, rounds, now) === "upcoming") {
                return (
                  <S.Mark key={round.id} as="span" style={{ left: left(at) }} $dim={dim}>
                    {body}
                  </S.Mark>
                );
              }
              return (
                <Link
                  key={round.id}
                  href={link(`/members/demoday/tracker?round=${round.number}`)}
                  passHref
                  legacyBehavior
                >
                  <S.Mark style={{ left: left(at) }} $dim={dim}>
                    {body}
                  </S.Mark>
                </Link>
              );
            })}
            <S.Mark as="span" style={{ left: "100%" }} $end>
              <b>{dotDate(season.eventAt)}</b>
              <span>데모데이</span>
            </S.Mark>
          </S.Marks>

          <S.Probe
            aria-hidden
            data-on={probe ? "" : undefined}
            data-edge={
              probe
                ? probe.day < total * 0.12
                  ? "start"
                  : probe.day > total * 0.88
                    ? "end"
                    : undefined
                : undefined
            }
            style={probe ? { transform: `translateX(${probe.x}px)` } : undefined}
          >
            <i />
            {probe && (
              <span>
                <b>{probeDay(probe.day).date}</b>
                {probeDay(probe.day).rest}
              </span>
            )}
          </S.Probe>

          <S.Ticks ref={ticks} $play={play} aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <i
                key={i}
                data-kind={
                  i === today
                    ? "today"
                    : i === total - 1 || marks.some((m) => m.at === i)
                      ? "due"
                      : undefined
                }
                style={play ? { animationDelay: `${180 + i * 7}ms` } : undefined}
              />
            ))}
          </S.Ticks>
        </S.Ruler>
      </S.Field>
    </S.CoverWrap>
  );
}
