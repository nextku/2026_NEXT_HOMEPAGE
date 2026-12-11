import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import React, { useState } from "react";
import useSWR from "swr";

import Select from "components/demoday/ui/Select";
import { useDemoday, useNow } from "lib/demoday/context";
import { LAST_HOURS, NEAR_HOURS, hoursText, opensAt } from "lib/demoday/remind";
import { currentRound, koDateTime } from "lib/demoday/time";
import type { MailLogEntry, Overview } from "lib/demoday/types";
import * as H from "styles/demoday/hub";
import * as S from "styles/demoday/manage";
import { Line } from "styles/demoday/shell";

import { WEEKDAYS, addDays, epochOf, toKst, weekdayOf, withTime } from "./kst";
import { useSeasonPatch } from "./useSeasonPatch";

/** 고를 수 있는 값. 마감 몇 시간 전부터 알림이 걸리는가. */
const HOURS = [78, 72, 60, 54, 48, 36, 30, 24, 18, 12, 6];

/**
 * 알림이 실제로 나가는 때.
 *
 * 메일은 하루 다섯 번, 0시 · 12시 · 18시 · 22시 · 23시(한국 시각)에 도는 예약
 * 작업이 보낸다(vercel.json). "마감 54시간 전" 은 그때부터 알림이 걸린다는 뜻이고,
 * 실제로는 그 뒤에 처음 오는 발송 때 나간다. 화면에는 그 시각을 적어야 받는 사람이
 * 언제 받는지 운영진이 알 수 있다. 이른 것부터 적는다(slotAfter 가 앞에서부터 찾는다).
 *
 * 마감 1시간 30분 전과 1시간 전의 알림은 고르는 값이 아니라 늘 나간다
 * (lib/demoday/remind.ts 의 NEAR_HOURS, LAST_HOURS).
 */
const SLOTS = ["00:00", "12:00", "18:00", "22:00", "23:00"];

function slotAfter(epoch: number) {
  const day = toKst(new Date(epoch));
  for (const d of [day, addDays(day, 1)]) {
    for (const t of SLOTS) {
      const at = epochOf(withTime(d, t));
      if (at >= epoch) return at;
    }
  }
  return epoch;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 기록의 종류를 우리말로. 모르는 값은 그대로 보여준다(숨기면 찾을 수 없다). */
function kindText(kind: string): { title: string; who: string } {
  // 1시간 30분 전 알림은 "remind-1.5" 로 적힌다.
  const remind = kind.match(/^remind-(\d+(?:\.\d+)?)$/);
  if (remind) {
    return { title: `마감 ${hoursText(Number(remind[1]))} 전 알림`, who: "아직 내지 않은 팀에게" };
  }
  const submit = kind.match(/^submit-t(\d+)$/);
  if (submit) return { title: `팀 ${submit[1]} 제출 알림`, who: "운영진에게" };
  if (kind === "review-request") return { title: "평가 요청", who: "평가자에게" };
  if (kind === "published") return { title: "평가 공개 알림", who: "모든 팀원에게" };
  return { title: kind, who: "" };
}

/**
 * 알림 메일.
 *
 * 이 묶음을 여는 까닭은 거의 하나다: "메일 못 받았어요" 가 나왔을 때 보냈는지
 * 확인하는 것. 그래서 기록이 먼저 나오고, 맨 위 줄은 "다음에 언제 나가는가" 다 -
 * 보낸 것과 보낼 것이 한 줄기로 이어져 읽힌다. 몇 시간 전에 보낼지를 정하는
 * 손잡이는 한 번 정하면 거의 안 건드리므로 그 아래에 둔다.
 */
export default function Mail({ data }: { data: Overview }) {
  const now = useNow();
  const { store } = useDemoday();
  const { value, save, errors, saving } = useSeasonPatch(data.season);
  const { data: log, error: logError } = useSWR("dd/mail-log", () => store.mailLog());

  const hours = value("remindHours")
    .slice()
    .sort((a, b) => b - a);
  const first = hours[0] ?? 54;
  const second = hours[1] ?? 12;

  // 다음 마감을 기준으로 "무슨 요일 몇 시" 인지 함께 적는다. 54시간 전이 언제인지 바로 떠오르지 않는다.
  const target = currentRound(data.rounds, now);
  const due = target ? new Date(target.dueAt).getTime() : 0;
  // 올림한다. 마감이 23:59:59 라 54시간 전은 17:59:59 인데, 그 1초 때문에 6시 발송을 놓친 것으로 세면 안 된다.
  // 1시간 30분 전 알림은 그보다 일찍, 22시 발송에 맞춰 걸린다(remind.ts 의 opensAt).
  const at = (h: number) => slotAfter(Math.ceil((due - opensAt(h) * 3600_000) / 60000) * 60000);
  const when = (h: number) => {
    if (!target) return undefined;
    const k = toKst(new Date(at(h)));
    return `${WEEKDAYS[weekdayOf(k.year, k.month, k.day)]} ${pad(k.hour)}:${pad(k.minute)}`;
  };
  const options = (list: number[]) =>
    list.map((h) => ({ value: String(h), label: `${h}시간 전`, hint: when(h) }));
  // 마감 전에 발송 시각이 한 번도 오지 않는 값은 고를 수 없게 뺀다(나가지 않는 알림이 된다).
  const all = Array.from(new Set([...HOURS, first, second]))
    .filter((h) => !target || at(h) < due || h === first || h === second)
    .sort((a, b) => b - a);

  const change = (a: number, b: number) => void save("remindHours", [a, b]);

  // 아직 나가지 않은 알림. 지금 쓰는 회차의 것만 센다.
  const planned =
    target && due > now.getTime()
      ? Array.from(new Set([first, second, NEAR_HOURS, LAST_HOURS]))
          .map((h) => ({ h, at: at(h) }))
          .filter((x) => x.at > now.getTime() && x.at < due)
      : [];
  const last = log && log.length > 0 ? log.reduce((a, b) => (a.sentAt > b.sentAt ? a : b)) : null;

  return (
    <S.Section id="mail" aria-labelledby="h-mail">
      <S.Head id="h-mail">
        알림 메일{" "}
        <span>
          {last
            ? `마지막 발송 ${koDateTime(last.sentAt)}`
            : "마감 전에 네 번, 아직 내지 않은 팀에게 보냅니다"}
        </span>
      </S.Head>

      {target &&
        planned.map((x) => (
          <S.Row key={x.h}>
            <S.RoundNo>
              {target.number}
              <small>회</small>
            </S.RoundNo>
            <S.Text>
              <b>마감 {hoursText(x.h)} 전 알림</b>
              <small>
                그때까지 내지 않은 팀에게
                {x.h === NEAR_HOURS
                  ? " · 쓴 글이 있으면 자동 제출을, 없으면 지금 써 달라고 알립니다"
                  : x.h === LAST_HOURS
                    ? " · 마감 때 자동 제출을 알립니다"
                    : ""}{" "}
                ·{" "}
                <time>{koDateTime(new Date(x.at).toISOString())}</time>
              </small>
            </S.Text>
            <H.Status $kind="doing">보낼 예정</H.Status>
          </S.Row>
        ))}

      <Log log={log} failed={!!logError} quiet={planned.length > 0} />

      <S.Setting style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div>
          <h3>보내는 때</h3>
          <p>
            메일은 하루 다섯 번, 0시 · 12시 · 18시 · 22시 · 23시에 나갑니다. 고른 시간이
            지난 뒤 처음 오는 발송 때 보내고, 그 전에 팀이 내면 보내지 않습니다. 마감 1시간 30분
            전과 1시간 전에는 아직 내지 않은 팀에게 알림이 한 번씩 더 나갑니다. 쓴 글이 있는
            팀에는 마감이 되면 그 글이 그대로 제출되고 그 뒤에 고치면 감점된다는 것을, 쓴 글이
            없는 팀에는 지금 써 달라는 것을 알립니다.
          </p>
          <p>
            마감이 지나면 그 회차의 평가자에게 평가 요청이, 평가가 공개되면 모든 팀원에게 공개
            알림이 나갑니다. 평가 요청에는 낸 팀과, 누르지 않아 자동으로 제출된 팀을 나누어
            적습니다.
          </p>
        </div>
        <S.Pair>
          <span>
            첫 번째
            <Select
              label="첫 번째 알림"
              value={String(first)}
              // 첫 번째는 두 번째보다 먼저여야 한다. 가장 작은 값은 고를 수 없다.
              options={options(all.filter((h) => h > Math.min(...all)))}
              onChange={(v) => {
                const a = Number(v);
                // 두 번째가 같거나 더 앞서게 되면, 첫 번째보다 늦은 것 가운데 가장 이른 것으로 민다.
                const b = second < a ? second : (all.find((h) => h < a) ?? 1);
                change(a, b);
              }}
            />
          </span>
          <span>
            두 번째
            <Select
              label="두 번째 알림"
              value={String(second)}
              options={options(all.filter((h) => h < first))}
              onChange={(v) => change(first, Number(v))}
            />
          </span>
        </S.Pair>
        {saving("remindHours") && <p aria-live="polite">저장 중…</p>}
        {errors.remindHours && <S.Bad role="alert">{errors.remindHours}</S.Bad>}
      </S.Setting>
    </S.Section>
  );
}

/* ─── 보낸 기록 ───────────────────────────────────────────────────────── */

type Group = { key: string; roundNumber: number; kind: string; entries: MailLogEntry[] };

function Log({
  log,
  failed,
  quiet,
}: {
  log: MailLogEntry[] | undefined;
  failed: boolean;
  /** 위에 "보낼 예정" 줄이 있는가. 있으면 "아직 없다" 는 말을 따로 하지 않는다. */
  quiet: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);

  if (failed) return <S.Empty>보낸 기록을 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</S.Empty>;
  if (!log) {
    // 기록 두 줄의 자리. 읽어 오면 같은 높이의 줄이 선다.
    return (
      <div aria-busy="true">
        {[0, 1].map((i) => (
          <S.Row key={i}>
            <Line $w="28px" $h={22} />
            <span>
              <Line $w="46%" $h={15} />
              <Line $w="64%" $h={13} style={{ marginTop: 8 }} />
            </span>
          </S.Row>
        ))}
      </div>
    );
  }
  if (log.length === 0) return quiet ? null : <S.Empty>아직 보낸 알림이 없습니다.</S.Empty>;

  // 회차와 종류로 묶는다. 한 번의 발송이 한 줄이 된다.
  const groups = new Map<string, Group>();
  for (const entry of log) {
    const key = `${entry.roundNumber}|${entry.kind}`;
    const g = groups.get(key) ?? { key, roundNumber: entry.roundNumber, kind: entry.kind, entries: [] };
    g.entries.push(entry);
    groups.set(key, g);
  }
  const list = Array.from(groups.values())
    .map((g) => ({
      ...g,
      entries: g.entries.slice().sort((a, b) => a.sentAt.localeCompare(b.sentAt)),
    }))
    .sort((a, b) => b.entries[0].sentAt.localeCompare(a.entries[0].sentAt));

  return (
    <>
      {list.map((g) => {
        const text = kindText(g.kind);
        const on = open === g.key;
        return (
          <React.Fragment key={g.key}>
            <S.LogRow
              type="button"
              aria-expanded={on}
              aria-controls={`mail-${g.key}`}
              onClick={() => setOpen(on ? null : g.key)}
            >
              <S.RoundNo>
                {g.roundNumber}
                <small>회</small>
              </S.RoundNo>
              <S.Text>
                <b>{text.title}</b>
                <small>
                  {text.who ? `${text.who} ` : ""}
                  {g.entries.length}통 · <time>{koDateTime(g.entries[0].sentAt)}</time>
                </small>
              </S.Text>
              <CaretDown size={15} weight="bold" aria-hidden />
            </S.LogRow>
            {/* 받은 주소는 펼쳤을 때만 그린다. 접힌 화면을 어깨 너머로 봐도 주소가 보이지 않게. */}
            {on && (
              <S.Addresses id={`mail-${g.key}`} aria-label="받은 주소">
                {g.entries.map((e) => (
                  <li key={e.id}>
                    <span>{e.toEmail}</span>
                    <span>{koDateTime(e.sentAt)}</span>
                  </li>
                ))}
              </S.Addresses>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
}
