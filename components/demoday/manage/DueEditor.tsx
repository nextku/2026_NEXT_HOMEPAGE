import { CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import React, { useEffect, useRef, useState } from "react";

import Select from "components/demoday/ui/Select";
import { koDateTime } from "lib/demoday/time";
import type { Round } from "lib/demoday/types";
import * as S from "styles/demoday/manage";
import * as R from "styles/demoday/review";

import {
  TIME_OPTIONS,
  WEEKDAYS,
  addDays,
  daysIn,
  epochOf,
  fromKst,
  sameDay,
  timeOf,
  toKst,
  toMinute,
  weekdayOf,
  withTime,
  type Kst,
} from "./kst";

/**
 * 마감을 옮기는 자리.
 *
 * 브라우저의 날짜 입력을 쓰지 않는다. 그것은 보는 사람의 시간대로 읽고 쓰는데,
 * 마감은 언제나 서울 시각이다. 달력과 시각을 직접 그리고 계산도 서울 달력으로 한다.
 *
 * 저장하기 전에 결과를 먼저 읽어 준다: 언제로 바뀌는지, 알림 메일은 언제 나가는지.
 * 마감은 서른 명의 한 주를 움직이는 값이라 눌러 보고 아는 것으로는 늦다.
 */
type Props = {
  round: Round;
  rounds: Round[];
  remindHours: number[];
  now: Date;
  onCancel: () => void;
  /** 저장. 실패하면 던진다. */
  onSave: (dueAt: string) => Promise<void>;
};

const iso = (epoch: number) => new Date(epoch).toISOString();

export default function DueEditor({ round, rounds, remindHours, now, onCancel, onSave }: Props) {
  const [picked, setPicked] = useState<Kst>(() => toKst(round.dueAt));
  const [view, setView] = useState(() => ({ year: picked.year, month: picked.month }));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const today = toKst(now);
  const due = epochOf(picked);
  const before = new Date(round.dueAt).getTime();
  const prev = rounds.find((r) => r.number === round.number - 1);
  const next = rounds.find((r) => r.number === round.number + 1);

  // 회차의 순서가 뒤집히면 "지금 쓰는 회차" 를 정하는 셈이 전부 어긋난다.
  const blocked =
    prev && due <= new Date(prev.dueAt).getTime()
      ? `${prev.number}회차 마감(${koDateTime(prev.dueAt)})보다 뒤여야 합니다.`
      : next && due >= new Date(next.dueAt).getTime()
        ? `${next.number}회차 마감(${koDateTime(next.dueAt)})보다 앞이어야 합니다.`
        : "";
  const unchanged = due === before;
  const past = due <= now.getTime();

  // 마감일들. 다른 회차의 것은 앞뒤 간격을, 이 회차의 것은 원래 날이 어디였는지를 보여준다.
  const others = rounds.map((r) => toKst(r.dueAt));

  const pickDay = (k: Pick<Kst, "year" | "month" | "day">) => {
    setPicked((p) => ({ ...p, ...k }));
    setView({ year: k.year, month: k.month });
    setConfirming(false);
  };

  /* 글쇠로 날짜를 옮기면 새로 고른 칸으로 초점이 따라가야 한다. */
  const grid = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    grid.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();
  }, [picked]);

  const onKey = (e: React.KeyboardEvent) => {
    const step =
      e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" ? -7 : e.key === "ArrowDown" ? 7 : 0;
    if (!step) return;
    e.preventDefault();
    follow.current = true;
    pickDay(addDays(picked, step));
  };

  const shift = (n: number) => {
    const d = new Date(Date.UTC(view.year, view.month - 1 + n, 1));
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 });
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await onSave(fromKst(picked));
    } catch (e) {
      setError(e instanceof Error ? e.message : "마감을 옮기지 못했습니다.");
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  // 고른 날이 보이는 달에 없으면 그 달의 첫날로 들어온다.
  const pickedInView = picked.year === view.year && picked.month === view.month;
  const lead = weekdayOf(view.year, view.month, 1);
  const count = daysIn(view.year, view.month);
  const reminders = remindHours
    .slice()
    .sort((a, b) => b - a)
    .map((h) => ({ h, at: toMinute(due - h * 3600_000) }));

  return (
    <S.Editor>
      <S.Cal>
        <S.CalHead>
          <b>
            {view.year}년 {view.month}월
          </b>
          <span>
            <button type="button" aria-label="앞 달" onClick={() => shift(-1)}>
              <CaretLeft size={16} weight="bold" />
            </button>
            <button type="button" aria-label="다음 달" onClick={() => shift(1)}>
              <CaretRight size={16} weight="bold" />
            </button>
          </span>
        </S.CalHead>
        <S.CalGrid
          ref={grid}
          role="group"
          aria-label={`${round.number}회차 마감 날짜`}
          onKeyDown={onKey}
        >
          {WEEKDAYS.map((w) => (
            <span key={w} aria-hidden>
              {w}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <i key={`pad-${i}`} aria-hidden />
          ))}
          {Array.from({ length: count }, (_, i) => {
            const day = { year: view.year, month: view.month, day: i + 1 };
            const on = sameDay(day, picked);
            const mark = others.some((o) => sameDay(o, day));
            return (
              <S.Day
                key={day.day}
                type="button"
                aria-pressed={on}
                aria-label={`${day.month}월 ${day.day}일 ${WEEKDAYS[weekdayOf(day.year, day.month, day.day)]}요일${
                  mark ? ", 마감일" : ""
                }${sameDay(day, today) ? ", 오늘" : ""}`}
                // 탭으로는 달력에 한 번만 들어온다. 그 안에서는 화살표로 옮긴다.
                tabIndex={on || (!pickedInView && i === 0) ? 0 : -1}
                $on={on}
                $today={sameDay(day, today)}
                $mark={mark}
                onClick={() => pickDay(day)}
              >
                {day.day}
              </S.Day>
            );
          })}
        </S.CalGrid>
      </S.Cal>

      <S.Form>
        <h3>시각</h3>
        <Select
          label="마감 시각"
          value={timeOf(picked)}
          options={
            TIME_OPTIONS.some((o) => o.value === timeOf(picked))
              ? TIME_OPTIONS
              : [{ value: timeOf(picked), label: timeOf(picked) }, ...TIME_OPTIONS]
          }
          onChange={(time) => {
            setPicked((p) => withTime(p, time));
            setConfirming(false);
          }}
        />

        <S.Preview>
          <div>
            <dt>지금</dt>
            <dd>{koDateTime(round.dueAt)}</dd>
          </div>
          <div>
            <dt>바꾼 뒤</dt>
            <dd>{unchanged ? "그대로입니다" : koDateTime(iso(due))}</dd>
          </div>
          <div>
            <dt>알림 메일</dt>
            <dd>
              {reminders.length === 0
                ? "보내지 않습니다"
                : reminders.map((r) => (
                    <span key={r.h} style={{ display: "block" }}>
                      {koDateTime(iso(r.at))}
                      {r.at <= now.getTime() ? " (이미 지남)" : ""}
                    </span>
                  ))}
              <small>마감을 옮기면 알림도 같이 옮겨집니다.</small>
            </dd>
          </div>
        </S.Preview>

        {blocked && <R.Bad role="alert">{blocked}</R.Bad>}
        {error && <R.Bad role="alert">{error}</R.Bad>}

        {confirming ? (
          <S.Warn role="alertdialog" aria-label="지난 시각으로 저장">
            <b>이미 지난 시각입니다</b>
            저장하면 {round.number}회차는 바로 마감된 것으로 바뀝니다. 쓰던 글은 그 시각에 제출된
            것으로 바뀌고, 쓴 글이 없는 팀이 그 뒤에 내면 지각으로 기록되고 점수에서 빠집니다.
            <S.Buttons>
              <R.Plain type="button" disabled={busy} onClick={() => setConfirming(false)}>
                취소
              </R.Plain>
              <R.Go type="button" disabled={busy} onClick={save}>
                {busy ? "저장하는 중…" : "그대로 저장"}
              </R.Go>
            </S.Buttons>
          </S.Warn>
        ) : (
          <S.Buttons>
            <R.Plain type="button" disabled={busy} onClick={onCancel}>
              취소
            </R.Plain>
            <R.Go
              type="button"
              disabled={busy || unchanged || !!blocked}
              onClick={() => (past ? setConfirming(true) : void save())}
            >
              {busy ? "저장하는 중…" : "저장"}
            </R.Go>
          </S.Buttons>
        )}
      </S.Form>
    </S.Editor>
  );
}
