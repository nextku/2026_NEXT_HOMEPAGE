import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useLink, useNow } from "lib/demoday/context";
import { daysUntil, dday, dotDate, koDate, koDateTime, phaseOf } from "lib/demoday/time";
import type { Round, Season } from "lib/demoday/types";
import * as S from "styles/demoday/hub";
import * as Sc from "styles/demoday/sea";

import Sea, { type SeaHandle } from "./Sea";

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
 * 표지는 손을 대면 반응한다(2026-12-02, 대표: "이 컨셉에 맞는 작동들"). 표지는 출항까지
 * 남은 날을 세는 판이고 눈금자는 그 날들이므로, 움직임도 전부 "날짜를 짚는 일" 이다.
 *   - 들어오면 남은 날이 큰 수에서 오늘 값까지 세며 내려온다(카운트다운).
 *   - 표지 어디에든 마우스를 올리면 그 가로 자리의 날을 바늘이 짚는다. 바늘 둘레의
 *     눈금이 솟고, 큰 숫자가 "그날이면 D-며칠" 로 바뀐다. 떠나면 오늘로 돌아온다.
 *   - 지나온 날의 눈금은 진하고 남은 날은 옅다. 얼마나 왔는지가 보인다.
 * 혼자 도는 움직임은 없다.
 */

const PLAYED = "dd-cover-played";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 들어올 때 며칠 위에서부터 세어 내려오는가. */
const COUNT_FROM = 21;

/**
 * 남은 날을 적는 큰 글자. "D-" 는 제자리에 있고 숫자만 칸 안에서 굴러 바뀐다.
 *
 * slots 는 칸 수다(오늘 값의 자릿수). 짚은 날의 값이 한 자리로 줄어도 칸은 그대로 두고
 * 뒤 칸을 비운다 - 칸이 줄면 글자 전체가 옆으로 밀린다.
 */
function Count({ value, slots }: { value: number; slots: number }) {
  const digits = String(Math.abs(value)).slice(0, slots).split("");
  return (
    <>
      <span>{value >= 0 ? "D-" : "D+"}</span>
      {Array.from({ length: slots }, (_, i) => {
        // 열 번째 줄은 빈 칸이다.
        const at = i < digits.length ? Number(digits[i]) : 10;
        return (
          <S.Digit key={i}>
            <span style={{ transform: `translateY(${-at}em)` }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, ""].map((d) => (
                <i key={d}>{d}</i>
              ))}
            </span>
          </S.Digit>
        );
      })}
    </>
  );
}

export default function Cover({ season, rounds }: { season: Season; rounds: Round[] }) {
  const now = useNow(60000);
  const link = useLink();
  const ticks = useRef<HTMLDivElement>(null);
  /** 짚고 있는 날(시작일부터 몇째 날)과 그 자리(px). */
  const [probe, setProbe] = useState<{ day: number; x: number } | null>(null);
  /** 마우스가 눈금 몇 번째 자리에 있는가(소수). 눈금을 솟게 하는 데만 쓰고 다시 그리지 않는다. */
  const pointer = useRef<number | null>(null);
  const sea = useRef<SeaHandle>(null);
  /** 배를 잡고 있는 동안에는 날짜를 짚지 않는다. 손은 배에 가 있다. */
  const holding = useRef(false);
  const lastMove = useRef<{ x: number; t: number } | null>(null);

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

  /* ── 남은 날 세기 ──────────────────────────────────────────────────── */

  /** 오늘 기준으로 남은 날. 지났으면 음수. */
  const base = total - 1 - today;
  const [shown, setShown] = useState(() =>
    base > 0 && !reduced() ? Math.min(base + COUNT_FROM, 99) : base,
  );
  const shownRef = useRef(shown);
  const roll = useRef(0);

  const rollTo = useCallback((to: number, ms: number) => {
    cancelAnimationFrame(roll.current);
    const from = shownRef.current;
    if (from === to || reduced()) {
      shownRef.current = to;
      setShown(to);
      return;
    }
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min((t - t0) / ms, 1);
      // 끝에서 느려진다. 마지막 며칠은 하나씩 넘어가는 것이 보인다.
      const eased = 1 - Math.pow(1 - p, 4);
      const next = Math.round(from + (to - from) * eased);
      shownRef.current = next;
      setShown(next);
      if (p < 1) roll.current = requestAnimationFrame(step);
    };
    roll.current = requestAnimationFrame(step);
  }, []);

  // 들어올 때, 그리고 날짜가 넘어가 남은 날이 바뀔 때 오늘 값으로 세어 간다.
  useEffect(() => {
    rollTo(base, 1200);
    return () => cancelAnimationFrame(roll.current);
  }, [base, rollTo]);

  /* ── 날짜 짚기 ─────────────────────────────────────────────────────── */

  const onMove = (e: React.PointerEvent) => {
    // 물은 손가락으로도 마우스로도 휘저을 수 있다. 얼마나 빨리 지나갔는지를 함께 넘긴다.
    const stamp = performance.now();
    const before = lastMove.current;
    if (before && stamp > before.t) {
      sea.current?.stir(e.clientX, e.clientY, ((e.clientX - before.x) / (stamp - before.t)) * 1000);
    }
    lastMove.current = { x: e.clientX, t: stamp };

    // 날짜는 마우스로만 짚는다. 좁은 화면의 눈금은 보는 것이다.
    if (e.pointerType !== "mouse" || !ticks.current || holding.current) return;
    const rect = ticks.current.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const day = Math.round(ratio * (total - 1));
    setProbe((p) => (p?.day === day ? p : { day, x: (day / (total - 1)) * rect.width }));
    // 짚은 둘레의 눈금을 솟게 하는 일은 Sea 가 한다(물결과 한 번에 적으려고).
    pointer.current = reduced() ? null : ratio * (total - 1);
  };

  const onLeave = () => {
    setProbe(null);
    pointer.current = null;
    lastMove.current = null;
  };

  const onHold = useCallback((held: boolean) => {
    holding.current = held;
    if (held) {
      setProbe(null);
      pointer.current = null;
    }
  }, []);

  // 짚는 동안에는 그날의 값을 바로 보여주고, 떠나면 오늘로 세어 돌아온다.
  const probing = probe !== null;
  const probeDayIndex = probe?.day ?? null;
  useEffect(() => {
    if (probeDayIndex === null) return;
    cancelAnimationFrame(roll.current);
    const value = total - 1 - probeDayIndex;
    shownRef.current = value;
    setShown(value);
  }, [probeDayIndex, total]);
  useEffect(() => {
    if (!probing) rollTo(base, 460);
    // 떠나는 순간에만 돈다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [probing]);

  /*
     큰 글자에 무엇을 적는가. 가만히 있을 때는 오늘의 말(D-52 · D-DAY · D+2)이고,
     세는 중이거나 짚는 중에는 숫자다. 글자 크기는 오늘의 말에 맞춘 그대로 둔다 -
     짚을 때마다 크기가 바뀌면 표지 전체가 출렁인다.
  */
  const settled = !probing && shown === base;
  // "D-DAY" 처럼 숫자가 아닌 말은 가만히 있을 때만 적는다.
  const worded = settled && !/^D[-+]\d+$/.test(count);
  const slots = Math.max(String(Math.abs(base)).length, 1);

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
      <S.Field onPointerMove={onMove} onPointerLeave={onLeave}>
        <Sc.Scene aria-hidden>
          <Sc.Sun />
          <Sc.FarSea />
        </Sc.Scene>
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
            {worded ? <span aria-hidden>{count}</span> : <Count value={shown} slots={slots} />}
          </S.Dd>
        </S.Big>

        <S.Ruler>
          <S.Marks>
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
                data-past={i < today ? "" : undefined}
                style={{ animationDelay: `${(play ? 180 : 60) + i * 7}ms` }}
              />
            ))}
          </S.Ticks>
        </S.Ruler>
        <Sea
          ref={sea}
          today={Math.min(Math.max(today, 0), total - 1) / (total - 1)}
          ticks={ticks}
          lens={pointer}
          onHold={onHold}
        />
        <Sc.Grain aria-hidden />
      </S.Field>
    </S.CoverWrap>
  );
}
