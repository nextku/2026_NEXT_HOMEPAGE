import { useMemo } from "react";
import useSWR from "swr";

import { useDemoday } from "lib/demoday/context";
import { diffDoc, tally, type DiffLine } from "lib/demoday/diff";
import { SECTIONS, type Version } from "lib/demoday/types";

/**
 * 버전 목록과, 버전마다 바로 앞 버전과의 차이.
 *
 * 목록(옆의 칸)과 본문(글의 자리)이 따로 그려지지만 같은 것을 읽는다. 목록의
 * "+38 −12" 와 본문의 표시가 서로 다른 계산에서 나오면 어긋난다.
 * 읽어 오는 것은 한 번이다(같은 열쇠라 SWR 이 묶는다).
 */
export type VersionDiff = { lines: Record<string, DiffLine[]>; added: number; removed: number };

const pad = (n: number) => String(n).padStart(2, "0");

/** 서울 시각으로 날짜와 시각을 나눠 준다. */
export function when(iso: string) {
  const f = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return {
    day: `${get("month")}월 ${get("day")}일 (${get("weekday")})`,
    /** 좁은 자리에 쓰는 짧은 날짜. 요일을 뺀다. */
    short: `${get("month")}월 ${get("day")}일`,
    time: `${pad(Number(get("hour")))}:${get("minute")}`,
  };
}

export const KIND: Record<Version["kind"], string> = {
  deadline: "마감 시점",
  submit: "제출",
  edit: "고침",
};

export function useVersions(reportId: string) {
  const { store } = useDemoday();
  const { data, error } = useSWR(["dd/versions", reportId], () => store.versions(reportId));

  const versions = useMemo(() => data ?? [], [data]);

  const diffs = useMemo(() => {
    const out = new Map<string, VersionDiff>();
    versions.forEach((v, i) => {
      const prev = versions[i - 1];
      const lines: Record<string, DiffLine[]> = {};
      let added = 0;
      let removed = 0;
      for (const sec of SECTIONS) {
        lines[sec.key] = diffDoc(prev?.content[sec.key], v.content[sec.key]);
        const t = tally(lines[sec.key]);
        // 맨 처음 버전은 전부 "생긴 것" 이라 숫자가 의미 없다. 세지 않는다.
        if (prev) {
          added += t.added;
          removed += t.removed;
        }
      }
      out.set(v.id, { lines, added, removed });
    });
    return out;
  }, [versions]);

  return { versions, diffs, loading: !data && !error, failed: !!error };
}
