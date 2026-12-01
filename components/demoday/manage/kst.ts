/**
 * 서울 달력으로 날짜를 다루는 셈.
 *
 * 마감은 언제나 한국 시각으로 정한다. 운영진이 해외에 있어도 "일요일 밤 12시"
 * 는 서울의 일요일 밤 12시여야 하므로, 브라우저의 시간대(new Date 의 getHours
 * 같은 것)를 쓰지 않고 여기서 직접 계산한다.
 *
 * 한국은 서머타임이 없다(1988년 이후). 그래서 UTC 에 아홉 시간을 더한 값을
 * 그대로 서울의 벽시계로 읽어도 틀리지 않는다.
 */

const OFFSET = 9 * 3600_000;

/** 서울 벽시계의 한 순간. month 는 1~12. */
export type Kst = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const pad = (n: number) => String(n).padStart(2, "0");

export function toKst(iso: string | Date): Kst {
  const t = (typeof iso === "string" ? new Date(iso) : iso).getTime() + OFFSET;
  const d = new Date(t);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

/** 서울 벽시계를 시각 문자열로. +09:00 을 붙여 어느 시간대의 것인지 남긴다. */
export function fromKst(k: Kst): string {
  return `${k.year}-${pad(k.month)}-${pad(k.day)}T${pad(k.hour)}:${pad(k.minute)}:${pad(k.second)}+09:00`;
}

export const epochOf = (k: Kst) =>
  Date.UTC(k.year, k.month - 1, k.day, k.hour, k.minute, k.second) - OFFSET;

/** 날짜만 옮긴다. 달과 해를 넘어가도 맞게 넘어간다. */
export function addDays(k: Kst, n: number): Kst {
  const d = new Date(Date.UTC(k.year, k.month - 1, k.day + n));
  return { ...k, year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 0(일) ~ 6(토). */
export const weekdayOf = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).getUTCDay();

export const daysIn = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

export const sameDay = (a: Pick<Kst, "year" | "month" | "day">, b: Pick<Kst, "year" | "month" | "day">) =>
  a.year === b.year && a.month === b.month && a.day === b.day;

/**
 * 시각 선택지.
 *
 * 마감은 "그날 밤 12시" 가 기본이라 23:59 를 맨 위에 둔다. 23:59 는 59초까지를
 * 뜻한다(그날이 끝나는 순간). 나머지는 정시다.
 */
export const TIME_OPTIONS: { value: string; label: string; hint?: string }[] = [
  { value: "23:59", label: "23:59", hint: "밤 12시" },
  ...Array.from({ length: 24 }, (_, i) => 23 - i).map((h) => ({
    value: `${pad(h)}:00`,
    label: `${pad(h)}:00`,
    hint: h === 12 ? "정오" : h === 0 ? "그날 0시" : undefined,
  })),
];

/**
 * 가장 가까운 분으로.
 *
 * 마감이 23:59:59 라서 "54시간 전" 은 17:59:59 가 된다. 그대로 적으면 17:59 로
 * 보이는데 사람은 "금요일 저녁 6시" 로 읽어야 한다.
 */
export const toMinute = (epoch: number) => Math.round(epoch / 60000) * 60000;

export const timeOf = (k: Kst) => `${pad(k.hour)}:${pad(k.minute)}`;

export function withTime(k: Kst, time: string): Kst {
  const [h, m] = time.split(":").map(Number);
  // 23:59 는 그날의 마지막 초까지다. 정시는 0초.
  return { ...k, hour: h, minute: m, second: h === 23 && m === 59 ? 59 : 0 };
}
