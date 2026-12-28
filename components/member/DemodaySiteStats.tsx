import React, { useEffect, useState } from "react";

import DailyChart from "components/member/DailyChart";
import StatsSkeleton from "components/member/StatsSkeleton";
import { createClient } from "lib/supabase/client";
import * as S from "styles/members/admin";

/**
 * 데모데이 공개 사이트(www.next-ku.com/demoday)의 통계.
 *
 * 그 사이트는 이 홈페이지와 따로 빌드되지만(레포의 demoday/) 기록은 여기
 * 데이터베이스의 demoday_site_events 에 쌓인다. 세는 일은
 * admin_demoday_site_stats() 가 하고 이 화면은 그 결과를 읽기 쉬운 말로 바꾼다.
 *
 * 사람 수는 브라우저 수다. 한 사람이 폰과 노트북으로 들어오면 둘로 센다.
 * 학회 내부 사람의 방문은 빠져 있다(로그인한 적이 있는 브라우저).
 */

type Action = {
  name: string;
  place: string | null;
  detail: string | null;
  count: number;
  people: number;
};

type Step = { detail: string; people: number };

type DemodaySiteStatsData = {
  days: number;
  events: number;
  funnel: { visitors: number; half: number; closing: number; signup: number };
  views: number;
  internal_visitors: number;
  devices: { device: string; visitors: number }[];
  sources: { source: string; visitors: number }[];
  campaigns: { campaign: string; visitors: number }[];
  sections: { place: string; people: number }[];
  scroll: Step[];
  stay: Step[];
  actions: Action[];
  daily: { day: string; visitors: number }[];
  daily_signup: { day: string; visitors: number }[];
};

const RANGES = [
  { days: 1, label: "오늘" },
  { days: 7, label: "최근 7일" },
  { days: 14, label: "최근 14일" },
  { days: 30, label: "최근 30일" },
];

const DEVICE: Record<string, string> = {
  mobile: "모바일",
  tablet: "태블릿",
  desktop: "PC",
  unknown: "알 수 없음",
};

/** 사이트의 구역. 화면에 놓인 순서다(demoday/src/app/page.tsx). */
const SECTIONS: [string, string][] = [
  ["hero", "표지"],
  ["intro", "데모데이 소개"],
  ["keynote", "키노트"],
  ["program", "타임테이블"],
  ["teams", "참가 팀"],
  ["judges", "심사위원"],
  ["audience", "참석자"],
  ["alumni", "알럼나이"],
  ["partners", "파트너"],
  ["closing", "마무리 · 신청 안내"],
  ["footer", "푸터"],
];
const PLACE: Record<string, string> = {
  ...Object.fromEntries(SECTIONS),
  nav: "상단 내비",
  page: "그 밖",
};

const SCROLL: [string, string][] = [
  ["p25", "25%까지"],
  ["p50", "절반까지"],
  ["p75", "75%까지"],
  ["p100", "맨 아래까지"],
];
const STAY: [string, string][] = [
  ["t10", "10초 이상"],
  ["t30", "30초 이상"],
  ["t60", "1분 이상"],
  ["t120", "2분 이상"],
  ["t300", "5분 이상"],
];

/** 링크가 가는 곳, 버튼이 하는 일 */
const DETAIL: Record<string, string> = {
  eventus: "이벤터스",
  map: "지도 열기",
  instagram: "인스타그램",
  linkedin: "링크드인",
  mail: "메일 보내기",
  tel: "전화 걸기",
  next_home: "학회 홈페이지",
  next_join: "지원 안내",
  next_privacy: "개인정보처리방침",
  next_terms: "이용약관",
  photo_prev: "이전 사진",
  photo_next: "다음 사진",
  top: "맨 위로",
  keynote: "키노트로",
  program: "타임테이블로",
  teams: "참가 팀으로",
  judges: "심사위원으로",
  visit: "오시는 길로",
};

const say = (dict: Record<string, string>, v: string | null) =>
  v ? (dict[v] ?? v) : null;

function actionLabel(a: Action) {
  const place = say(PLACE, a.place);
  const detail = say(DETAIL, a.detail);
  const join = (...parts: (string | null)[]) =>
    parts.filter(Boolean).join(" · ");
  switch (a.name) {
    case "signup_click":
      return join("참관 신청", place);
    default:
      return join(detail ?? a.name, place);
  }
}

const GROUPS: { title: string; names: string[] }[] = [
  { title: "참관 신청 버튼 (누른 자리)", names: ["signup_click"] },
  { title: "나가는 링크", names: ["link_click"] },
  { title: "페이지 안 이동 · 버튼", names: ["nav_click", "ui_click"] },
];

function Rows({
  rows,
  unit = "명",
}: {
  rows: { key: string; label: string; value: number; sub?: string }[];
  unit?: string;
}) {
  if (rows.length === 0) return <S.Empty>기록 없음</S.Empty>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <S.StatRows>
      {rows.map((r) => (
        <S.StatRow key={r.key} $ratio={r.value / max}>
          <span>{r.label}</span>
          <strong>
            {r.value.toLocaleString()}
            <em>{r.sub ?? unit}</em>
          </strong>
        </S.StatRow>
      ))}
    </S.StatRows>
  );
}

/** 정해진 순서대로 늘어놓고, 방문자 대비 몇 %인지 붙인다. 기록이 없는 단계는 0 으로 둔다. */
function ordered(
  order: [string, string][],
  got: { key: string; people: number }[],
  visitors: number,
) {
  const map = new Map(got.map((g) => [g.key, g.people]));
  const known = order.map(([key, label]) => ({ key, label }));
  // 목록에 없는 이름(사이트에 구역이 새로 생긴 경우)도 버리지 않고 뒤에 붙인다.
  const extra = got
    .filter((g) => !order.some(([key]) => key === g.key))
    .map((g) => ({ key: g.key, label: g.key }));
  return [...known, ...extra].map(({ key, label }) => {
    const value = map.get(key) ?? 0;
    return {
      key,
      label,
      value,
      sub: `명 · ${visitors > 0 ? Math.round((value / visitors) * 100) : 0}%`,
    };
  });
}

export default function DemodaySiteStats() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<DemodaySiteStatsData | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    setFailed(null);
    createClient()
      .rpc("admin_demoday_site_stats", { p_days: days })
      .then(({ data: d, error }) => {
        if (!alive) return;
        if (error) setFailed(error.message);
        else setData(d as DemodaySiteStatsData);
      });
    return () => {
      alive = false;
    };
  }, [days]);

  const f = data?.funnel;
  const steps = f
    ? [
        { label: "사이트 방문", value: f.visitors },
        { label: "절반 이상 읽음", value: f.half },
        { label: "신청 안내까지 도달", value: f.closing },
        { label: "참관 신청 클릭", value: f.signup },
      ]
    : [];
  const top = steps[0]?.value ?? 0;
  const visitors = f?.visitors ?? 0;
  const deviceTotal = (data?.devices ?? []).reduce((n, d) => n + d.visitors, 0);

  return (
    <>
      <S.StatBar>
        {RANGES.map((r) => (
          <S.Chip
            key={r.days}
            type="button"
            $on={days === r.days}
            onClick={() => setDays(r.days)}
          >
            {r.label}
          </S.Chip>
        ))}
      </S.StatBar>

      {failed ? (
        <S.Empty>데모데이 사이트 통계를 불러오지 못했습니다. {failed}</S.Empty>
      ) : !data ? (
        <StatsSkeleton />
      ) : data.events === 0 ? (
        <S.Empty>
          이 기간에 쌓인 데모데이 사이트 기록이 없습니다.
          {data.internal_visitors > 0 &&
            ` (학회 내부 방문 ${data.internal_visitors}명은 세지 않습니다.)`}
        </S.Empty>
      ) : (
        <>
          <S.Funnel>
            {steps.map((s, i) => {
              const prev = i === 0 ? null : steps[i - 1];
              const rate =
                prev && prev.value > 0
                  ? Math.round((s.value / prev.value) * 100)
                  : null;
              return (
                <S.FunnelStep
                  key={s.label}
                  $ratio={top > 0 ? s.value / top : 0}
                  $last={i === steps.length - 1}
                >
                  <div>
                    <span className="label">{s.label}</span>
                    <span className="count">
                      {s.value.toLocaleString()}
                      <small>명</small>
                    </span>
                  </div>
                  <div className="track">
                    <span className="fill" />
                  </div>
                  {rate !== null && (
                    <S.FunnelDrop>
                      앞 단계에서 <b>{rate}%</b> 이어짐
                    </S.FunnelDrop>
                  )}
                </S.FunnelStep>
              );
            })}
          </S.Funnel>

          <S.StatBlock style={{ marginBottom: "clamp(2.4rem, 4vw, 3.6rem)" }}>
            <h2>일별 방문자</h2>
            <DailyChart rows={data.daily ?? []} days={data.days} />
            <S.Notice style={{ marginTop: "0.8rem" }}>
              방문 {visitors.toLocaleString()}명이 페이지를{" "}
              {data.views.toLocaleString()}번 열었습니다. 학회 내부 방문{" "}
              {data.internal_visitors.toLocaleString()}명은 빠져 있습니다.
            </S.Notice>
          </S.StatBlock>

          <S.StatBlock style={{ marginBottom: "clamp(2.4rem, 4vw, 3.6rem)" }}>
            <h2>일별 참관 신청 클릭</h2>
            <DailyChart rows={data.daily_signup ?? []} days={data.days} />
            <S.Notice style={{ marginTop: "0.8rem" }}>
              버튼을 누른 사람 수입니다. 실제로 신청서를 낸 수는 이벤터스에서
              확인합니다.
            </S.Notice>
          </S.StatBlock>

          <S.StatGrid>
            <S.StatBlock>
              <h2>어느 구역까지 봤나</h2>
              <Rows
                rows={ordered(
                  SECTIONS,
                  data.sections.map((s) => ({
                    key: s.place,
                    people: s.people,
                  })),
                  visitors,
                )}
              />
            </S.StatBlock>

            <S.StatBlock>
              <h2>스크롤 깊이</h2>
              <Rows
                rows={ordered(
                  SCROLL,
                  data.scroll.map((s) => ({ key: s.detail, people: s.people })),
                  visitors,
                )}
              />
            </S.StatBlock>

            <S.StatBlock>
              <h2>머문 시간</h2>
              <Rows
                rows={ordered(
                  STAY,
                  data.stay.map((s) => ({ key: s.detail, people: s.people })),
                  visitors,
                )}
              />
            </S.StatBlock>

            {GROUPS.map((g) => (
              <S.StatBlock key={g.title}>
                <h2>{g.title}</h2>
                <Rows
                  rows={data.actions
                    .filter((a) => g.names.includes(a.name))
                    .map((a) => ({
                      key: `${a.name}-${a.place}-${a.detail}`,
                      label: actionLabel(a),
                      value: a.count,
                      sub: `회 · ${a.people.toLocaleString()}명`,
                    }))}
                />
              </S.StatBlock>
            ))}

            <S.StatBlock>
              <h2>기기</h2>
              <Rows
                rows={data.devices
                  .filter((d) => d.visitors > 0)
                  .map((d) => ({
                    key: d.device,
                    label: DEVICE[d.device] ?? d.device,
                    value: d.visitors,
                    sub: `명 · ${
                      deviceTotal > 0
                        ? Math.round((d.visitors / deviceTotal) * 100)
                        : 0
                    }%`,
                  }))}
              />
            </S.StatBlock>

            <S.StatBlock>
              <h2>유입 경로</h2>
              <Rows
                rows={data.sources
                  .filter((s) => s.visitors > 0)
                  .map((s) => ({
                    key: s.source,
                    label:
                      s.source === "next-ku.com" ? "NEXT 홈페이지" : s.source,
                    value: s.visitors,
                  }))}
              />
            </S.StatBlock>

            {data.campaigns.length > 0 && (
              <S.StatBlock>
                <h2>캠페인 (utm)</h2>
                <Rows
                  rows={data.campaigns.map((c) => ({
                    key: c.campaign,
                    label: c.campaign,
                    value: c.visitors,
                  }))}
                />
              </S.StatBlock>
            )}
          </S.StatGrid>
        </>
      )}
    </>
  );
}
