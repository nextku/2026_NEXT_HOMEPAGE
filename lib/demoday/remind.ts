/**
 * 마감 알림의 때와 말.
 *
 * 메일을 보내는 자리(pages/api/demoday/mail.ts)와 운영 화면
 * (components/demoday/manage/Mail.tsx)이 같은 값을 본다. 두 곳에 따로 적어 두면
 * 한쪽만 고쳐져서, 화면이 말하는 발송 시각과 실제 발송이 어긋난다.
 *
 * 여기에는 계산과 글만 둔다. 읽고 보내는 일은 mail.ts 가 한다 - 그래서 이 파일은
 * 서버에서도 브라우저에서도 불러 쓸 수 있고, 따로 떼어 시험할 수 있다.
 */

/** 마지막 알림. 마감 이만큼 전부터 걸린다. 시즌 설정과 상관없이 늘 보낸다(대표가 정함, 2026-12-06). */
export const LAST_HOURS = 1;

/**
 * 마지막 알림 앞에 한 번 더. 마감 1시간 30분 전부터 걸린다(대표가 정함, 2026-12-10).
 * 쓴 글이 있는 팀에는 "지금 내용으로 자동 제출된다" 를, 쓴 글이 없는 팀에는 "지금 써
 * 달라" 를 제목부터 다르게 말한다. 이것도 시즌 설정과 상관없이 늘 보낸다.
 */
export const NEAR_HOURS = 1.5;

/**
 * 1시간 30분 전 알림은 이만큼 일찍부터 걸린다.
 *
 * Vercel 의 예약 작업은 이 요금제에서 적어 둔 분에 돌지 않는다. 문서가 보장하는 것은
 * 정시로 적은 작업이 그 시(時) 안에 돈다는 것까지다(저녁 6시 작업은 매번 18:05 였다).
 * 처음에는 이 알림의 작업을 22:30 으로 적었는데, 2026-12-10 에 22시대에는 돌지 않았고
 * 메일은 23:20 에 나갔다. 그래서 작업은 22:00 정시로 적고(vercel.json), 알림은 22:00
 * 부터 걸리게 둔다. 22시대의 어느 때에 돌든 걸려 있어야 그날 이 알림이 나간다 - 다음
 * 작업은 23시대이고, 그때는 마지막 알림이 대신 나간다. 메일에는 실제로 남은 시간을
 * 적으므로 일찍 나가도 틀린 말이 되지 않는다.
 */
export const NEAR_SLACK_HOURS = 0.5;

/**
 * 이 알림이 걸리기 시작하는 때. 마감 몇 시간 전부터인가.
 *
 * 보내는 쪽(reminderDue)과 "보낼 예정" 을 적는 운영 화면이 같은 값을 쓴다. 따로 셈하면
 * 화면은 22:30 을 기다리는데 메일은 22시 발송 때 나가는 식으로 어긋난다.
 */
export function opensAt(h: number) {
  return h + (h === NEAR_HOURS ? NEAR_SLACK_HOURS : 0);
}

/** 시즌에서 고른 값에, 늘 보내는 둘을 더한 것. 마감에서 먼 것부터. */
export function reminderHours(chosen: number[] | null | undefined) {
  return Array.from(
    new Set([...(chosen ?? []).filter((h) => h > 0), NEAR_HOURS, LAST_HOURS]),
  ).sort((a, b) => b - a);
}

/**
 * 지금 보낼 알림. 걸려 있는 것 가운데 마감에 가장 가까운 것 하나, 없으면 null.
 *
 * 하나만 고르는 까닭: 예약 작업이 한 번 빠져 두 알림이 한꺼번에 걸려도 두 통이
 * 가지 않게. 학회원의 브라우저가 불렀을 때(byCron 이 false)는 마지막 알림만 본다 -
 * 이유는 mail.ts 의 FRESH_MS 위에 적었다.
 */
export function reminderDue(hoursLeft: number, hours: number[], byCron: boolean): number | null {
  if (hoursLeft <= 0) return null;
  const due = hours.filter(
    (h) => hoursLeft <= opensAt(h) && (byCron || h <= LAST_HOURS),
  );
  return due.length > 0 ? Math.min(...due) : null;
}

/** "54시간", "1시간 30분", "30분". 알림의 이름에 쓴다. */
export function hoursText(h: number) {
  return leftText(h * 60);
}

/** 남은 시간. "1시간 25분", "1시간", "55분". 1분보다 적게 남았어도 1분이라고 한다. */
export function leftText(minutes: number) {
  const m = Math.max(1, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h === 0) return `${rest}분`;
  return rest === 0 ? `${h}시간` : `${h}시간 ${rest}분`;
}

export type ReminderCopy = {
  subject: string;
  title: string;
  /** HTML 에 그대로 들어간다. */
  lead: string;
  /** 단추의 이름. */
  cta: string;
};

/**
 * 알림의 글.
 *
 * 세 갈래다.
 *   며칠 전부터 걸리는 알림   마감이 언제인지
 *   1시간 30분 전             쓴 글이 있으면 "지금 내용으로 자동 제출된다", 없으면 "지금 써 달라"
 *   마지막(1시간 전)          남은 시간과, 마감 때 무슨 일이 일어나는지
 *
 * 이름과 팀 이름은 HTML 에 들어가므로 부르는 쪽이 esc 해서 넘긴다. 제목에는 넣지 않는다.
 */
export function reminderCopy(a: {
  /** reminderDue 가 고른 값. */
  h: number;
  round: number;
  name: string;
  team: string;
  /** 이 팀이 쓴 글이 있는가. 있으면 마감 때 그 글이 그대로 제출된다. */
  started: boolean;
  /**
   * 받는 사람이 이 글을 쓸 수 있는가. 팀에 속한 운영진은 쓰지 못한다(0038). 그 사람에게는
   * 쓰라고 하지 않고 팀원에게 알려 달라고 하며, 단추도 화면과 같은 "팀 글 보기" 다.
   */
  writes: boolean;
  minutesLeft: number;
  /** "오늘 밤 12시" 처럼 마감을 부르는 말. */
  dueText: string;
  /** 지각 감점. 0 이면 적지 않는다. */
  penalty: number;
  /** 마감 뒤 수정 감점. 0 이면 적지 않는다. */
  editPenalty: number;
}): ReminderCopy {
  const n = a.round;
  const tracker = `${a.name}님, ${a.team}의 ${n}회차 위클리 트래커`;
  const left = leftText(a.minutesLeft);
  const editCost = `수정 기록이 남고, 의미 있는 수정이면 평가 점수에서 ${
    a.editPenalty > 0 ? `${a.editPenalty}점이 ` : ""
  }감점됩니다.`;
  const lateCost = `마감까지 쓴 글이 없으면 제출되지 않고, 마감을 넘겨 내면 지각으로 기록${
    a.penalty > 0 ? `되고 평가 점수에서 ${a.penalty}점이 감점됩니다.` : "됩니다."
  }`;
  // 화면(트래커 목록)이 팀에 속한 운영진에게 하는 말과 같다.
  const forStaff = a.writes
    ? ""
    : " 운영진은 위클리 트래커를 쓰지 않습니다. 글은 팀원이 쓰고 내니 팀원에게 알려 주세요.";
  const go = a.writes ? "트래커 쓰러 가기" : "팀 글 보기";

  if (a.h <= LAST_HOURS) {
    return {
      subject: `[NEXT] ${n}회차 위클리 트래커가 곧 마감됩니다. 아직 제출되지 않았습니다`,
      title: `${n}회차 마감까지 ${left} 남았습니다`,
      lead: a.started
        ? `${tracker}가 아직 제출되지 않았습니다. 마감이 지나면 그때까지 쓴 글이 그대로 제출됩니다. 그 뒤에 고치면 ${editCost}${forStaff}`
        : `${tracker}가 아직 제출되지 않았습니다. 아직 쓴 글이 없습니다. ${lateCost}${forStaff}`,
      cta: go,
    };
  }

  if (a.h === NEAR_HOURS) {
    return a.started
      ? {
          subject: `[NEXT] ${n}회차 위클리 트래커가 마감 때 지금 내용으로 자동 제출됩니다`,
          title: "지금 쓴 내용이 마감 때 그대로 제출됩니다",
          lead: `${tracker}가 아직 제출되지 않았습니다. 마감까지 ${left} 남았습니다. 제출을 누르지 않아도 마감이 되면 지금까지 쓴 내용이 그대로 제출됩니다. ${a.writes ? "고칠 곳이 있으면 마감 전에 고쳐 주세요. " : ""}마감 뒤에 고치면 ${editCost}${forStaff}`,
          cta: a.writes ? "트래커 확인하러 가기" : "팀 글 보기",
        }
      : {
          subject: `[NEXT] ${n}회차 위클리 트래커를 아직 쓰지 않았습니다. ${
            a.writes ? "지금 써 주세요" : "팀원에게 알려 주세요"
          }`,
          title: `${n}회차 마감까지 ${left} 남았습니다`,
          lead: `${tracker}에 아직 쓴 글이 없습니다. ${a.writes ? "지금 바로 써 주세요. " : ""}${lateCost}${forStaff}`,
          cta: go,
        };
  }

  return {
    subject: `[NEXT] ${n}회차 위클리 트래커 마감은 ${a.dueText}입니다`,
    title: `${n}회차 위클리 트래커를 아직 내지 않았습니다`,
    lead: `${tracker}가 아직 제출되지 않았습니다. 마감이 지나면 그때까지 쓴 글이 그대로 제출되고, 그 뒤에 고치면 기록이 남아 점수에서 빠집니다.${forStaff}`,
    cta: go,
  };
}
