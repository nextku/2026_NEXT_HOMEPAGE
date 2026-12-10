import type { ReportBrief, Round } from "./types";

/**
 * 날짜와 회차 상태.
 *
 * 마감은 "금요일 밤 12시" 처럼 한국 시각으로 말한다. 학회원이 교환학생으로
 * 나가 있어도 마감이 달라지지 않으므로, 보는 사람의 시간대가 아니라 항상
 * 서울 시각으로 적는다.
 */

const TZ = "Asia/Seoul";

const parts = (iso: string | Date) => {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const f = new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: get("weekday"),
    hour: get("hour"),
    minute: get("minute"),
  };
};

const pad = (n: number) => String(n).padStart(2, "0");

/** 12. 06 */
export function dotDate(iso: string) {
  const p = parts(iso);
  return `${pad(p.month)}. ${pad(p.day)}`;
}

/** 2027. 01. 23 */
export function dotDateFull(iso: string) {
  const p = parts(iso);
  return `${p.year}. ${pad(p.month)}. ${pad(p.day)}`;
}

/** 토요일 12:30 */
export function weekdayTime(iso: string) {
  const p = parts(iso);
  return `${p.weekday}요일 ${p.hour}:${p.minute}`;
}

/** 12월 6일 (일) */
export function koDate(iso: string) {
  const p = parts(iso);
  return `${p.month}월 ${p.day}일 (${p.weekday})`;
}

/** 12월 6일 (일) 23:59 */
export function koDateTime(iso: string) {
  const p = parts(iso);
  return `${p.month}월 ${p.day}일 (${p.weekday}) ${p.hour}:${p.minute}`;
}

/** 서울 달력으로 며칠 남았는가. 오늘이면 0, 지났으면 음수. */
export function daysUntil(iso: string, now = new Date()) {
  const a = parts(now);
  const b = parts(iso);
  const day = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 86400000;
  return day(b.year, b.month, b.day) - day(a.year, a.month, a.day);
}

/**
 * 남은 시간을 한마디로.
 *
 * 하루가 넘게 남으면 날 수로, 그 안쪽이면 시간과 분으로 말한다. 마감 날
 * "D-0" 만 보여주면 지금이 아침인지 밤 11시인지 알 수 없다.
 */
export function remainText(iso: string, now = new Date()) {
  const ms = new Date(iso).getTime() - now.getTime();
  if (ms <= 0) return "마감";
  const min = Math.floor(ms / 60000);
  if (min < 60) return `${Math.max(min, 1)}분 남음`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}시간 ${min % 60}분 남음`;
  return `${daysUntil(iso, now)}일 남음`;
}

/** D-4 · D-DAY · D+2 */
export function dday(iso: string, now = new Date()) {
  const n = daysUntil(iso, now);
  if (n === 0) return "D-DAY";
  return n > 0 ? `D-${n}` : `D+${-n}`;
}

export type RoundPhase = "upcoming" | "writing" | "review" | "published";

/**
 * 회차가 지금 어느 단계인가.
 *
 * 쓰는 기간은 앞 회차 마감부터 이 회차 마감까지다. 따로 "열림" 시각을 두지
 * 않는다 - 한 주에 쓰는 글은 한 장이므로 앞의 것이 닫히면 다음 것이 열린다.
 */
export function phaseOf(round: Round, rounds: Round[], now = new Date()): RoundPhase {
  if (round.publishedAt) return "published";
  const t = now.getTime();
  if (t > new Date(round.dueAt).getTime()) return "review";
  const prev = rounds.find((r) => r.number === round.number - 1);
  if (prev && t <= new Date(prev.dueAt).getTime()) return "upcoming";
  return "writing";
}

/**
 * 아직 열리지 않은 회차가 언제 열리는가. 앞 회차의 마감을 받는다.
 *
 * "12월 6일 (일) 밤에 열립니다". 마감이 밤이 아니면 시각까지 적는다. 이 말은 화면
 * 여러 곳(일정, 트래커, 팀 화면)에 나오므로 한 곳에서 만든다.
 */
export function opensText(prevDueAt: string) {
  const hour = Number(parts(prevDueAt).hour);
  return hour >= 21 ? `${koDate(prevDueAt)} 밤에 열립니다` : `${koDateTime(prevDueAt)}에 열립니다`;
}

/** 지금 쓰는 회차. 전부 지났으면 마지막 회차. */
export function currentRound(rounds: Round[], now = new Date()) {
  const sorted = [...rounds].sort((a, b) => a.number - b.number);
  return (
    sorted.find((r) => now.getTime() <= new Date(r.dueAt).getTime()) ??
    sorted[sorted.length - 1] ??
    null
  );
}

/** 마감을 넘겨서 냈는가. */
export function isLate(brief: Pick<ReportBrief, "submittedAt">, round: Round) {
  return (
    !!brief.submittedAt &&
    new Date(brief.submittedAt).getTime() > new Date(round.dueAt).getTime()
  );
}

/**
 * 누가 눌러서 낸 것이 아니라 마감 때 자동으로 제출된 글인가.
 *
 * 마감 때 쓴 글이 있으면 그 글이 마감 시각에 제출된 것으로 바뀐다
 * (0037_demoday_auto_submit.sql). 그때 제출 시각을 마감 시각으로 적으므로 둘이
 * 같으면 자동 제출이다. 사람이 누른 시각이 마감과 한 치도 안 어긋날 일은 없다.
 */
export function isAutoSubmit(brief: Pick<ReportBrief, "submittedAt">, round: Round) {
  return (
    !!brief.submittedAt &&
    new Date(brief.submittedAt).getTime() === new Date(round.dueAt).getTime()
  );
}

/** 제출 · 지각 제출 · 자동 제출. 낸 글 옆에 적는 말이다. */
export function submitWord(brief: Pick<ReportBrief, "submittedAt">, round: Round) {
  if (isLate(brief, round)) return "지각 제출";
  return isAutoSubmit(brief, round) ? "자동 제출" : "제출";
}

/** 몇 분 전 · 3일 전 · 12월 6일 */
export function agoText(iso: string, now = new Date()) {
  const diff = now.getTime() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}시간 전`;
  const day = Math.floor(hour / 24);
  if (day < 7) return `${day}일 전`;
  const p = parts(iso);
  return `${p.month}월 ${p.day}일`;
}
