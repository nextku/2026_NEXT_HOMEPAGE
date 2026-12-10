import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { useLink, useNow } from "lib/demoday/context";
import {
  daysUntil,
  dday,
  dotDate,
  dotDateFull,
  koDate,
  koDateTime,
  phaseOf,
  weekdayTime,
} from "lib/demoday/time";
import { hasPrize } from "lib/demoday/labels";
import type { Round, Season } from "lib/demoday/types";
import { COVER_FONT_STYLESHEET } from "styles/demoday/base";
import * as S from "styles/demoday/hub";

/**
 * 표지.
 *
 * 데모데이 장표의 첫 장("01 표지", Figma)을 옮겼다(2026-12-02, 대표: "메인 출항 부분은
 * 이거처럼"). 밤하늘에 SHIP 을 크게 세우고, I 의 자리에 발사되는 로켓이 선다.
 *
 * 시안의 사실 줄(행사 · 기간 · 발표)에 일시와 장소를 더했다. 시안의 왼쪽 위 로고는 뺐다 -
 * 바로 위에 떠 있는 내비게이션에 같은 로고가 있다.
 *
 * 아래의 눈금자는 장식이 아니라 일정표다 - 준비 기간의 하루가 눈금 하나이고, 마감일은
 * 긴 눈금, 오늘은 굵은 눈금이다. 눈금 위의 날짜는 갈 수 있는 회차만 링크다. 아직 열리지
 * 않은 회차는 글자일 뿐이다.
 *
 * 마우스
 *   - S · H · P 와 로켓(I) 가운데 마우스를 올린 것만 위로 올라간다(대표: "올린 글자만 위로
 *     올라가게"). 떠나면 제자리로 내려온다(styles/demoday/hub.ts 의 lift).
 *   - 표지 어디에든 올리면 그 가로 자리의 날을 바늘이 짚는다. 바늘 둘레의 눈금이 솟고, 남은
 *     날이 "그날이면 D-며칠" 로 바뀐다. 떠나면 오늘로 돌아온다.
 * 혼자 도는 움직임은 없다. 들어올 때 글자가 한 번 올라올 뿐이다.
 */

const PLAYED = "dd-cover-played";
const ASSETS = "/images/demoday/cover";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Cover({
  season,
  rounds,
  teams,
}: {
  season: Season;
  rounds: Round[];
  teams: number;
}) {
  const now = useNow(60000);
  const link = useLink();
  const ticks = useRef<HTMLDivElement>(null);
  /** 짚고 있는 날(시작일부터 몇째 날)과 그 자리(px). */
  const [probe, setProbe] = useState<{ day: number; x: number } | null>(null);

  // 표지에서만 쓰는 서체. 한 번 붙인 것은 떼지 않는다(Shell 의 useFontLinks 와 같은 방식).
  useEffect(() => {
    if (document.querySelector(`link[href="${COVER_FONT_STYLESHEET}"]`)) return;
    const el = document.createElement("link");
    el.rel = "stylesheet";
    el.href = COVER_FONT_STYLESHEET;
    document.head.appendChild(el);
  }, []);

  /*
   * 들어와서 처음 한 번만 움직인다. 탭을 오갈 때마다 글자가 다시 올라오면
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
  const nextDue = marks.find((m) => m.at >= today);

  /* ── 날짜 짚기 ─────────────────────────────────────────────────────── */

  /** 짚은 둘레의 눈금을 솟게 한다. 다시 그리지 않고 눈금에 바로 적는다. */
  const swell = (at: number | null) => {
    const els = ticks.current?.children;
    if (!els) return;
    for (let i = 0; i < els.length; i++) {
      const el = els[i] as HTMLElement;
      if (at === null) {
        el.style.transform = "";
        continue;
      }
      const d = i - at;
      const k = Math.exp(-(d * d) / 5);
      el.style.transform = k > 0.02 ? `scaleY(${1 + k * 1.3})` : "";
    }
  };

  const onMove = (e: React.PointerEvent) => {
    // 좁은 화면의 표지는 보는 것이다. 손가락으로는 짚지 않는다.
    if (e.pointerType !== "mouse") return;

    if (!ticks.current) return;
    const rect = ticks.current.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const day = Math.round(ratio * (total - 1));
    setProbe((p) => (p?.day === day ? p : { day, x: (day / (total - 1)) * rect.width }));
    if (!reduced()) swell(ratio * (total - 1));
  };

  const onLeave = () => {
    setProbe(null);
    swell(null);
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
    return {
      date: dotDate(iso),
      rest: [weekday && `${weekday}요일`, probeText(day)].filter(Boolean).join(" · "),
    };
  };

  const compact = (iso: string) => dotDateFull(iso).replace(/ /g, "");
  const prizes = rounds.filter(hasPrize).sort((a, b) => a.number - b.number);
  const weeks = Math.round((total - 1) / 7);
  const count = dday(season.eventAt, now);
  // 짚는 동안에는 "그날이면 D-며칠" 을 보여준다.
  const shown = probe ? (probe.day === total - 1 ? "D-DAY" : `D-${total - 1 - probe.day}`) : count;

  return (
    <S.CoverWrap aria-label={`${season.title} 개요`}>
      <S.Field onPointerMove={onMove} onPointerLeave={onLeave}>
        <S.Canvas>
          <S.Facts>
            <div>
              <dt>행사</dt>
              <dd>{season.title}</dd>
            </div>
            <div>
              <dt>기간</dt>
              <dd>
                {compact(season.startAt)} ~ {compact(season.eventAt)} · {weeks}주
              </dd>
            </div>
            <div>
              <dt>일시</dt>
              <dd>{koDateTime(season.eventAt)}</dd>
            </div>
            <div>
              <dt>장소</dt>
              <dd>{season.venue ?? "추후 안내"}</dd>
            </div>
            <div>
              <dt>발표</dt>
              <dd>
                {season.season}기 {teams}팀
              </dd>
            </div>
            {/* 상금이 있는 회차. 값만 주황이다(DESIGN.md 5-1). */}
            {prizes.length > 0 && (
              <div data-prize="">
                <dt>상금</dt>
                <dd>{prizes.map((r) => `${r.number}회차`).join(" · ")}</dd>
              </div>
            )}
          </S.Facts>

          <S.Scene>
            <S.Words $play={play}>
              <S.Ko>출항</S.Ko>
              <S.Tagline>{"만든 것을 세상에 내보내는\n사람들의 무대"}</S.Tagline>
              <S.EventDate>{dotDateFull(season.eventAt)}</S.EventDate>
              <S.EventTime aria-label={`${weekdayTime(season.eventAt)}, 행사까지 ${count}`}>
                {weekdayTime(season.eventAt)} · {shown}
              </S.EventTime>
            </S.Words>

            <S.Art aria-hidden>
              <S.Launch src={`${ASSETS}/launch.webp`} alt="" draggable={false} />
              <S.Letters $at={78.75}>
                <S.Letter>
                  <S.Glyph $i={0} $play={play}>
                    S
                  </S.Glyph>
                </S.Letter>
                <S.Letter>
                  <S.Glyph $i={1} $play={play}>
                    H
                  </S.Glyph>
                </S.Letter>
              </S.Letters>
              <S.Letters $at={897.01}>
                <S.Letter>
                  <S.Glyph $i={2} $play={play}>
                    P
                  </S.Glyph>
                </S.Letter>
              </S.Letters>
              <S.Rocket>
                <S.RocketHit />
                <S.RocketBody src={`${ASSETS}/body.webp`} alt="" draggable={false} />
              </S.Rocket>
              <S.Smoke src={`${ASSETS}/smoke.webp`} alt="" draggable={false} />
            </S.Art>

            <S.BottomShade aria-hidden />

            <S.Ruler>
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
                    data-past={i < today ? "" : undefined}
                    style={{ animationDelay: `${(play ? 180 : 60) + i * 7}ms` }}
                  />
                ))}
              </S.Ticks>
            </S.Ruler>
          </S.Scene>

          <S.TopShade aria-hidden />
        </S.Canvas>
      </S.Field>
    </S.CoverWrap>
  );
}
