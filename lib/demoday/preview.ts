import type { JSONContent } from "@tiptap/react";

import { DELIVERABLE_MAX_TEXT } from "./resumable";
import { StoreError, type DemodayStore } from "./store";
import { writesTracker } from "./types";
import type {
  Comment,
  Evaluation,
  Here,
  MailLogEntry,
  Overview,
  Person,
  Report,
  ReportBrief,
  ReportContent,
  Round,
  SeasonSettings,
  Submission,
  Team,
  TeamScore,
  Version,
  Viewer,
} from "./types";

/**
 * 미리보기 저장소.
 *
 * 개발 서버에서만 켜진다. DB 에 표가 생기기 전에도, 로그인하지 않고도 모든
 * 화면을 열어볼 수 있게 한다. 역할과 시점을 바꿔 가며 확인하는 용도이기도 하다 -
 * 팀원이 보는 화면, 평가자가 보는 화면, 공개된 뒤의 화면은 실제로는 며칠
 * 간격으로 서로 다른 사람에게만 보이므로, 이런 장치 없이는 한 번에 볼 방법이 없다.
 *
 * 여기 담긴 글은 화면을 채우기 위한 견본이다. 실제 팀의 기록이 아니다.
 *
 * 자료는 이 브라우저에만 남는다. 아래 "시점" 을 다시 고르면 처음 상태로 돌아간다.
 */

export type Scene = "writing" | "review" | "results";

export const SCENES: { key: Scene; label: string; clock: string }[] = [
  { key: "writing", label: "1회차 작성 중", clock: "2026-12-03T21:00:00+09:00" },
  { key: "review", label: "1회차 평가 중", clock: "2026-12-08T10:00:00+09:00" },
  { key: "results", label: "2회차 공개 뒤", clock: "2026-12-15T12:00:00+09:00" },
];

/* ─── 사람 ─────────────────────────────────────────────────────────────── */

/*
   여기 나오는 이름은 모두 지어낸 것이다. 실제 학회원이 아니다.
   이 저장소는 공개되어 있다. 실제 이름으로 견본 글과 견본 평가를 적어 두면 그
   사람이 쓰지 않은 말이 그 사람 이름으로 남는다. 팀 구성만 실제와 같은 크기
   (2 · 3 · 4 · 4 · 4 · 3명)로 맞췄다.
*/

const STAFF = ["강도윤", "서지후", "문태오", "류하린", "채은솔", "표민재", "방시우", "육현우", "변준서", "염다인"];

const TEAM_ROSTER: string[][] = [
  ["정하은", "변준서"],
  ["한서윤", "임도현", "송예린"],
  ["권준혁", "황민규", "안유진", "홍성훈"],
  ["전재윤", "고서준", "양건우", "손소율"],
  ["백태민", "허채원", "유지안", "강도윤"],
  ["남하윤", "심수아", "문태오"],
];

const idOf = (name: string) => `p-${name}`;

const PEOPLE: Record<string, Person> = {};
for (const name of STAFF) {
  PEOPLE[idOf(name)] = {
    id: idOf(name),
    name,
    label: name === "강도윤" ? "15기 대표" : "15기 운영진",
    staff: true,
  };
}
for (const team of TEAM_ROSTER) {
  for (const name of team) {
    if (!PEOPLE[idOf(name)]) PEOPLE[idOf(name)] = { id: idOf(name), name, label: "15기" };
  }
}

/*
   프로필 카드의 견본. 메일은 example.com, 학과는 순서대로 돌려 붙인 것이다.
   사람이 지어낸 이름이므로 학과도 누구의 것이 아니다. 사진은 두지 않는다 -
   사진이 없을 때의 머릿글자 타일이 대부분의 학회원이 보게 될 모양이다.
*/
const DEPARTMENTS = ["컴퓨터학과", "경영학과", "산업경영공학부", "디자인조형학부", "통계학과", "미디어학부"];
Object.values(PEOPLE).forEach((person, i) => {
  person.email = `member${String(i + 1).padStart(2, "0")}@example.com`;
  person.department = DEPARTMENTS[i % DEPARTMENTS.length];
  person.avatarUrl = null;
});

export const PERSONAS: { id: string; label: string; hint: string }[] = [
  { id: idOf("한서윤"), label: "한서윤", hint: "팀 2 팀장" },
  { id: idOf("임도현"), label: "임도현", hint: "팀 2 팀원" },
  { id: idOf("서지후"), label: "서지후", hint: "운영진 · 평가자" },
  { id: idOf("강도윤"), label: "강도윤", hint: "운영진 · 팀 5" },
];

/* ─── 견본 글 ──────────────────────────────────────────────────────────── */

const p = (text: string): JSONContent => ({
  type: "paragraph",
  content: text ? [{ type: "text", text }] : undefined,
});
const ul = (...items: string[]): JSONContent => ({
  type: "bulletList",
  content: items.map((t) => ({ type: "listItem", content: [p(t)] })),
});
const doc = (...nodes: JSONContent[]): JSONContent => ({ type: "doc", content: nodes });

const SAMPLE: ReportContent[] = [
  {
    done: doc(
      p("랜딩 페이지를 열고 에브리타임 세 개 게시판에 글을 올렸습니다."),
      ul(
        "방문 412명, 사전 신청 37명 (전환 9.0%)",
        "신청자 37명 중 12명과 15분씩 통화",
        "결제 의사를 물은 9명 가운데 4명이 월 4,900원이면 쓰겠다고 답함",
      ),
      p("통화 결과를 보고 기능 목록에서 그룹 공유를 빼기로 결정했습니다."),
    ),
    lesson: doc(
      p("신청 전환은 예상(5%)보다 높았지만, 통화에서는 문제의 급함이 약했습니다. 12명 중 8명이 지금 쓰는 방법이 불편하긴 해도 버틸 만하다고 했습니다."),
      p("원인은 대상을 넓게 잡은 데 있다고 봅니다. 시험 2주 전 학생만 따로 보면 4명 모두 당장 필요하다고 답했습니다."),
    ),
    kpi: doc(ul("사전 신청 37명 (목표 50명, 74%)", "인터뷰 12건 (목표 10건)", "유료 의향 4명")),
    plan: doc(
      ul(
        "대상을 시험 2주 전 학생으로 좁혀 랜딩 문구를 다시 쓴다",
        "좁힌 대상으로 20명을 더 모아 전환을 다시 잰다",
        "결제 페이지를 붙여 실제 결제 3건을 만든다",
      ),
    ),
    help: doc(p("결제 연동(토스페이먼츠) 경험이 있는 분께 30분 정도 여쭤보고 싶습니다.")),
  },
  {
    done: doc(
      p("MVP 첫 버전을 배포했습니다. 지인 8명에게 써 보게 하고 화면을 녹화했습니다."),
      ul("8명 중 5명이 첫 화면에서 무엇을 눌러야 할지 몰라 멈춤", "끝까지 써 본 사람 3명"),
    ),
    lesson: doc(p("기능을 만드는 데 시간을 다 썼고, 첫 화면 설명을 붙이지 않았습니다. 다음에는 배포 전에 한 명에게라도 먼저 보여 주겠습니다.")),
    kpi: doc(ul("사용 테스트 8명", "완주 3명 (37.5%)", "매출 0원")),
    plan: doc(ul("첫 화면을 한 가지 행동만 남기고 다시 만든다", "새 화면으로 10명 테스트, 완주 7명 목표")),
    help: doc(p("")),
  },
  {
    done: doc(p("카페 사장님 6곳을 직접 찾아가 인터뷰했습니다. 2곳이 시범 사용에 동의했습니다.")),
    lesson: doc(p("메일로 보낸 40곳은 답이 1곳뿐이었습니다. 찾아가는 편이 훨씬 빨랐습니다.")),
    kpi: doc(ul("방문 인터뷰 6곳", "시범 사용 동의 2곳", "메일 회신 1 / 40")),
    plan: doc(ul("시범 2곳에 설치하고 일주일 사용 기록을 받는다", "같은 상권에서 10곳을 더 방문한다")),
    help: doc(p("성수동 쪽 카페 사장님을 아시는 분이 있으면 소개 부탁드립니다.")),
  },
];

const textOf = (node: JSONContent | undefined): string => {
  if (!node) return "";
  if (node.text) return node.text;
  return (node.content ?? []).map(textOf).join(" ");
};

const statsOf = (content: ReportContent) => {
  const text = Object.values(content).map(textOf).join(" ").replace(/\s+/g, " ").trim();
  return { excerpt: text.slice(0, 160), charCount: text.replace(/\s/g, "").length };
};

/* ─── 처음 상태 ────────────────────────────────────────────────────────── */

type Db = {
  teams: Team[];
  rounds: Round[];
  reports: Report[];
  evaluations: Evaluation[];
  comments: Comment[];
  submissions: Submission[];
  versions: Version[];
  /** 운영 화면에서 바꾼 시즌 설정. 없으면 기본값이다. */
  settings?: Partial<SeasonSettings>;
};

// 1회차는 일요일 밤 마감이었다. 2회차부터 금요일 밤이다(2026-12-10 에 옮겼다).
const DUE = [
  "2026-12-06T23:59:59+09:00",
  "2026-12-11T23:59:59+09:00",
  "2026-12-25T23:59:59+09:00",
  "2027-01-01T23:59:59+09:00",
  "2027-01-08T23:59:59+09:00",
  "2027-01-15T23:59:59+09:00",
];

function seed(scene: Scene): Db {
  const teams: Team[] = TEAM_ROSTER.map((names, i) => ({
    id: `t${i + 1}`,
    number: i + 1,
    name: [null, "스터디메이트", null, "한잔", null, null][i],
    serviceName: [null, "시험 2주 전 요약 노트", null, "동네 카페 단골 관리", null, null][i],
    tagline: null,
    logoUrl: null,
    links: [],
    members: names.map((name, j) => ({
      id: `tm-${i}-${j}`,
      profileId: idOf(name),
      name,
      isLead: j === 0,
    })),
  }));

  const evaluatorIds = [idOf("서지후"), idOf("류하린"), idOf("채은솔")];

  const rounds: Round[] = DUE.map((dueAt, i) => ({
    id: `r${i + 1}`,
    number: i + 1,
    dueAt,
    isSelection: i % 2 === 1,
    publishMode: "manual",
    publishedAt: null,
    publishedBy: null,
    selectedTeamId: null,
    selectionNote: null,
    evaluatorIds: scene === "writing" && i > 0 ? [] : i < 2 ? evaluatorIds : [],
  }));

  const reports: Report[] = [];
  const blank = (team: Team, round: Round): Report => ({
    id: `rep-${team.id}-${round.id}`,
    teamId: team.id,
    roundId: round.id,
    status: "draft",
    submittedAt: null,
    started: false,
    viewCount: 0,
    content: {},
    excerpt: null,
    charCount: 0,
    submittedBy: null,
    lastEditedBy: null,
    updatedAt: "2026-11-28T09:00:00+09:00",
  });
  for (const team of teams) for (const round of rounds) reports.push(blank(team, round));

  const fill = (
    teamNo: number,
    roundNo: number,
    sample: number,
    submittedAt: string | null,
    partial = false,
  ) => {
    const r = reports.find((x) => x.teamId === `t${teamNo}` && x.roundId === `r${roundNo}`)!;
    const full = SAMPLE[sample % SAMPLE.length];
    r.content = partial ? { done: full.done, lesson: full.lesson } : full;
    Object.assign(r, statsOf(r.content));
    r.started = true;
    r.lastEditedBy = teams[teamNo - 1].members[0].profileId;
    r.updatedAt = submittedAt ?? "2026-12-03T19:20:00+09:00";
    if (submittedAt) {
      r.status = "submitted";
      r.submittedAt = submittedAt;
      r.submittedBy = teams[teamNo - 1].members[0].profileId;
    }
  };

  const evaluations: Evaluation[] = [];
  const judge = (
    teamNo: number,
    roundNo: number,
    who: string,
    s: [number, number, number, number],
    comment: string,
    done = true,
  ) => {
    evaluations.push({
      id: `ev-${teamNo}-${roundNo}-${who}`,
      reportId: `rep-t${teamNo}-r${roundNo}`,
      evaluatorId: idOf(who),
      scores: { numbers: s[0], honesty: s[1], cause: s[2], plan: s[3] },
      comment,
      status: done ? "done" : "draft",
      completedAt: done ? "2026-12-08T09:00:00+09:00" : null,
      updatedAt: "2026-12-08T09:00:00+09:00",
    });
  };

  if (scene === "writing") {
    fill(2, 1, 0, null, true);
    fill(4, 1, 2, "2026-12-03T18:02:00+09:00");
    fill(1, 1, 1, null, true);
  }

  if (scene === "review" || scene === "results") {
    fill(1, 1, 1, "2026-12-06T22:10:00+09:00");
    fill(2, 1, 0, "2026-12-06T23:41:00+09:00");
    // 팀 3 은 제출을 누르지 않았다. 마감 때 쓴 글이 그대로 제출된 팀이다(자동 제출).
    fill(3, 1, 2, rounds[0].dueAt);
    const auto = reports.find((x) => x.id === "rep-t3-r1")!;
    auto.submittedBy = null;
    auto.updatedAt = "2026-12-06T23:20:00+09:00";
    fill(4, 1, 2, "2026-12-03T18:02:00+09:00");
    fill(5, 1, 0, "2026-12-07T01:12:00+09:00");
    // 팀 6 은 내지 않았다. 안 낸 팀이 화면에서 어떻게 보이는지도 봐야 한다.

    judge(2, 1, "서지후", [4, 4, 4, 3], "전환 9.0%에서 멈추지 않고 통화로 급함을 다시 확인한 점이 좋았습니다. 대상을 좁힌 근거가 4명이라 다음 주에 숫자를 더 모으면 판단이 분명해집니다.");
    judge(4, 1, "서지후", [3, 3, 3, 3], "방문과 메일을 나란히 적어 준 덕분에 무엇이 통했는지 바로 보였습니다. 시범 2곳에서 무엇을 잴지 미리 정해 두면 좋겠습니다.");
    judge(1, 1, "서지후", [3, 4, 2, 3], "멈춘 지점을 숨기지 않고 적었습니다. 왜 첫 화면 설명이 빠졌는지보다, 다음에 같은 일이 안 생기게 할 장치를 적어 주세요.", scene === "results");
  }

  if (scene === "results") {
    for (const who of ["류하린", "채은솔"]) {
      judge(1, 1, who, [3, 3, 2, 3], "첫 화면 문제를 영상으로 확인한 방법이 좋았습니다.");
      judge(2, 1, who, [4, 3, 4, 4], "숫자와 판단이 한 줄로 이어집니다. 결제 3건 목표가 구체적입니다.");
      judge(3, 1, who, [3, 3, 3, 2], "찾아가는 방식의 효과가 숫자로 보입니다. 다음 주 계획이 조금 넓습니다.");
      judge(4, 1, who, [3, 3, 3, 3], "시범 사용 동의를 받은 과정이 잘 적혀 있습니다.");
      judge(5, 1, who, [2, 3, 2, 3], "한 일은 많은데 숫자가 적습니다. 다음에는 결과를 수로 적어 주세요.");
    }
    judge(3, 1, "서지후", [3, 3, 3, 2], "메일 1/40 을 그대로 적어 준 것이 좋았습니다.");
    judge(5, 1, "서지후", [2, 3, 2, 2], "마감을 넘겨 제출했습니다. 내용은 솔직하지만 계획이 지난주와 같습니다.");

    for (let t = 1; t <= 6; t += 1) {
      fill(t, 2, t, `2026-12-11T2${t % 3}:1${t}:00+09:00`);
      for (const who of ["서지후", "류하린", "채은솔"]) {
        const base = t === 2 ? 4 : t === 4 ? 3 : 2 + (t % 2);
        judge(t, 2, who, [base, Math.min(4, base + 1), base, base], "지난주에 세운 계획을 그대로 실행하고 결과를 숫자로 닫았습니다.");
      }
    }

    rounds[0].publishedAt = "2026-12-09T21:00:00+09:00";
    rounds[0].publishedBy = idOf("서지후");
    rounds[1].publishedAt = "2026-12-13T21:00:00+09:00";
    rounds[1].publishedBy = idOf("서지후");
    rounds[1].selectedTeamId = "t2";
    rounds[1].selectionNote = "두 주 연속으로 계획과 결과가 숫자로 이어졌고, 안 된 것을 먼저 적었습니다.";
    reports.forEach((r) => {
      if (r.roundId === "r1" || r.roundId === "r2") r.viewCount = 3 + ((r.teamId.charCodeAt(1) * 7) % 11);
    });
  }

  const comments: Comment[] = [
    {
      id: "c1",
      reportId: "rep-t2-r1",
      parentId: null,
      authorId: idOf("임도현"),
      scope: "team",
      section: "kpi",
      body: "유료 의향 4명은 통화한 12명 기준인지, 물어본 9명 기준인지 적어 두면 좋겠습니다.",
      deletedAt: null,
      createdAt: "2026-12-03T20:30:00+09:00",
    },
  ];

  /*
     버전 견본. 평가 중인 시점에는 팀 2 가 마감 뒤에 두 번 고친 것으로 둔다 -
     버전 기록 화면과 평가 화면의 "마감 뒤 수정" 표시를 볼 수 있어야 한다.
  */
  const versions: Version[] = [];
  if (scene !== "writing") {
    // 자동으로 제출된 팀 3 의 마감 시점.
    const kept = reports.find((x) => x.id === "rep-t3-r1")!;
    versions.push({
      id: "v-auto-t3",
      reportId: kept.id,
      kind: "deadline",
      late: false,
      content: kept.content,
      charCount: kept.charCount,
      authorId: kept.lastEditedBy,
      createdAt: rounds[0].dueAt,
      updatedAt: rounds[0].dueAt,
    });
  }
  if (scene !== "writing") {
    const rep = reports.find((x) => x.id === "rep-t2-r1")!;
    const at = (iso: string, kind: Version["kind"], late: boolean, content: ReportContent, who: string): Version => ({
      id: `v-${versions.length + 1}`,
      reportId: rep.id,
      kind,
      late,
      content,
      ...{ charCount: statsOf(content).charCount },
      authorId: idOf(who),
      createdAt: iso,
      updatedAt: iso,
    });
    const first = SAMPLE[0];
    const draft: ReportContent = { done: first.done, lesson: first.lesson };
    versions.push(at("2026-12-04T20:10:00+09:00", "edit", false, draft, "한서윤"));
    versions.push(at("2026-12-06T22:30:00+09:00", "edit", false, { ...first, help: doc(p("")) }, "임도현"));
    versions.push(at("2026-12-06T23:41:00+09:00", "submit", false, { ...first, help: doc(p("")) }, "한서윤"));
    versions.push(at("2026-12-06T23:59:59+09:00", "deadline", false, { ...first, help: doc(p("")) }, "한서윤"));
    const fixedKpi: ReportContent = {
      ...first,
      kpi: doc(ul("사전 신청 41명 (목표 50명, 82%)", "인터뷰 12건 (목표 10건)", "유료 의향 4명 (물어본 9명 기준)")),
      help: doc(p("")),
    };
    versions.push(at("2026-12-07T00:14:00+09:00", "edit", true, fixedKpi, "한서윤"));
    versions.push(at("2026-12-07T09:02:00+09:00", "edit", true, { ...fixedKpi, help: first.help }, "임도현"));
    rep.content = { ...fixedKpi, help: first.help };
    Object.assign(rep, statsOf(rep.content));
  }

  /*
     제출물 견본. 공개 뒤 시점에는 몇 팀이 낸 것으로 둔다 - 운영진의 현황표가
     비어 있으면 낸 칸과 안 낸 칸이 어떻게 보이는지 확인할 수 없다.
     주소(path)는 견본 표시("sample:")다. 실제 파일은 없다.
  */
  const submissions: Submission[] = [];
  if (scene === "results") {
    const file = (
      teamNo: number,
      deliverableId: string,
      fileName: string,
      sizeBytes: number,
      createdAt: string,
      note: string | null = null,
    ) =>
      submissions.push({
        id: `s-sample-${submissions.length + 1}`,
        deliverableId,
        teamId: `t${teamNo}`,
        path: `sample:${fileName}`,
        fileName,
        sizeBytes,
        mime: null,
        note,
        uploadedBy: teams[teamNo - 1].members[0].profileId,
        createdAt,
      });
    file(2, "d-logo-symbol", "studymate-symbol.svg", 6_200, "2026-12-11T21:10:00+09:00");
    file(2, "d-logo", "studymate-logo.svg", 18_400, "2026-12-11T21:14:00+09:00");
    file(2, "d-logo", "studymate-logo-v2.svg", 21_900, "2026-12-14T10:02:00+09:00", "글자 굵기를 맞췄습니다");
    file(4, "d-logo", "hanjan-logo.png", 412_000, "2026-12-12T18:40:00+09:00");
    file(4, "d-xbanner", "hanjan-xbanner.pdf", 8_420_000, "2026-12-14T23:05:00+09:00");
  }

  return { teams, rounds, reports, evaluations, comments, submissions, versions };
}

/** DB 의 트리거(demoday_keep_version)가 하는 일을 미리보기에서 흉내 낸다. */
function keepVersion(db: Db, r: Report, before: ReportContent, beforeCount: number, persona: string) {
  const round = db.rounds.find((o) => o.id === r.roundId)!;
  const now = preview.now();
  const late = now.getTime() > new Date(round.dueAt).getTime();
  const mine = db.versions.filter((v) => v.reportId === r.id);

  if (late && !mine.some((v) => v.kind === "deadline")) {
    db.versions.push({
      id: `v-${Date.now()}-d`,
      reportId: r.id,
      kind: "deadline",
      late: false,
      content: before,
      charCount: beforeCount,
      authorId: r.lastEditedBy,
      createdAt: round.dueAt,
      updatedAt: round.dueAt,
    });
  }

  const gap = (late ? 10 : 30) * 60000;
  const open = [...mine]
    .reverse()
    .find(
      (v) =>
        v.kind === "edit" &&
        v.late === late &&
        v.authorId === persona &&
        now.getTime() - new Date(v.updatedAt).getTime() < gap,
    );
  if (open) {
    open.content = r.content;
    open.charCount = r.charCount;
    open.updatedAt = now.toISOString();
  } else {
    db.versions.push({
      id: `v-${Date.now()}`,
      reportId: r.id,
      kind: "edit",
      late,
      content: r.content,
      charCount: r.charCount,
      authorId: persona,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  }
}

/**
 * DB 의 demoday_auto_submit 이 하는 일을 미리보기에서 흉내 낸다.
 *
 * 마감이 지난 회차에서, 마감 때 쓴 글이 있는데 작성 중으로 남은 글을 마감 시각에
 * 제출된 것으로 바꾼다. 마감 때 비어 있던 글은 그대로 둔다. 바꾼 것이 있으면 true.
 */
function autoSubmit(db: Db) {
  const now = preview.now().getTime();
  db.versions = db.versions ?? [];
  let changed = false;
  for (const r of db.reports) {
    if (r.status !== "draft") continue;
    const round = db.rounds.find((o) => o.id === r.roundId);
    if (!round || round.publishedAt || now <= new Date(round.dueAt).getTime()) continue;
    const kept = db.versions.find((v) => v.reportId === r.id && v.kind === "deadline");
    if ((kept ? kept.charCount : r.charCount) <= 0) continue;
    if (!kept) {
      db.versions.push({
        id: `v-${r.id}-d`,
        reportId: r.id,
        kind: "deadline",
        late: false,
        content: r.content,
        charCount: r.charCount,
        authorId: r.lastEditedBy,
        createdAt: round.dueAt,
        updatedAt: round.dueAt,
      });
    }
    r.status = "submitted";
    r.submittedAt = round.dueAt;
    r.submittedBy = null;
    changed = true;
  }
  return changed;
}

/* ─── 상태 보관 ────────────────────────────────────────────────────────── */

/*
   둘로 나눠 담는다.

   누구로, 어느 시점을 보는가   탭마다 다르다(sessionStorage). 탭 하나는 팀장,
                                다른 탭은 팀원으로 열어 놓고 동시 편집을 본다.
   자료                         탭끼리 같이 쓴다(localStorage). 한 탭에서 제출하면
                                다른 탭에도 제출된 것으로 보여야 한다.

   자료를 바꾼 탭은 다른 탭에 "바뀌었다" 고만 알리고, 받은 탭은 다시 읽는다.
   실제 서버에서도 같은 방식이다 - 알림에는 내용을 싣지 않고, 내용은 각자
   권한대로 다시 읽는다.
*/

const VIEW_KEY = "dd-preview";
const dbKey = (scene: Scene) => `dd-preview-db:${scene}`;

type View = { scene: Scene; persona: string; loadedAt: number };

let view: View | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((fn) => fn());

let signal: BroadcastChannel | null = null;
function channel() {
  if (signal || typeof BroadcastChannel === "undefined") return signal;
  signal = new BroadcastChannel("dd-preview-signal");
  // 다른 탭이 자료를 바꿨다. 이 탭이 읽어 둔 것을 다시 읽게 한다.
  signal.onmessage = tell;
  return signal;
}

function currentView(): View {
  if (view) return view;
  try {
    const raw = window.sessionStorage.getItem(VIEW_KEY);
    if (raw) {
      view = { ...(JSON.parse(raw) as View), loadedAt: Date.now() };
      channel();
      return view;
    }
  } catch {
    /* 저장소를 못 쓰는 창이면 메모리로만 돈다 */
  }
  view = { scene: "writing", persona: PERSONAS[0].id, loadedAt: Date.now() };
  channel();
  return view;
}

function saveView() {
  try {
    window.sessionStorage.setItem(VIEW_KEY, JSON.stringify(view));
  } catch {
    /* 막혀 있으면 넘어간다 */
  }
  tell();
}

/** 지금 자료. 부를 때마다 새로 읽는다 - 다른 탭이 그 사이에 바꿨을 수 있다. */
function open() {
  const v = currentView();
  let db: Db | null = null;
  try {
    const raw = window.localStorage.getItem(dbKey(v.scene));
    if (raw) db = JSON.parse(raw) as Db;
  } catch {
    /* 깨진 값이면 새로 만든다 */
  }
  if (!db) {
    db = seed(v.scene);
    commit(db, false);
  }
  // 실제로는 서버가 마감 뒤에 바꾼다. 미리보기에서는 읽을 때마다 본다.
  if (autoSubmit(db)) commit(db);
  return { db, persona: v.persona };
}

/** 자료를 적고, 다른 탭에 알린다. */
function commit(db: Db, announce = true) {
  try {
    window.localStorage.setItem(dbKey(currentView().scene), JSON.stringify(db));
  } catch {
    /* 가득 찼으면 이번 변경은 이 탭에만 남는다 */
  }
  if (announce) {
    channel()?.postMessage("changed");
    tell();
  }
}

export const preview = {
  /** 미리보기를 쓸 수 있는 환경인가. 배포된 사이트에서는 언제나 false 다. */
  available: process.env.NODE_ENV !== "production",

  get scene() {
    return currentView().scene;
  },
  get persona() {
    return currentView().persona;
  },
  /** 시점을 바꾸면 그 시점의 견본을 처음 상태로 되돌린다. 쓰던 글도 지운다. */
  setScene(scene: Scene) {
    view = { scene, persona: currentView().persona, loadedAt: Date.now() };
    try {
      Object.keys(window.localStorage)
        .filter((k) => k.startsWith("dd-doc:"))
        .forEach((k) => window.localStorage.removeItem(k));
    } catch {
      /* 못 지우면 예전 글이 남을 뿐이다 */
    }
    commit(seed(scene), false);
    channel()?.postMessage("changed");
    saveView();
  },
  setPersona(persona: string) {
    currentView().persona = persona;
    saveView();
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  /** 견본의 "지금". 정해 둔 시각에서 흐른다 - 멈춰 있으면 남은 시간이 줄지 않는다. */
  now() {
    const v = currentView();
    const base = new Date(SCENES.find((x) => x.key === v.scene)!.clock).getTime();
    return new Date(base + (Date.now() - v.loadedAt));
  },
};

/* ─── 저장소 ───────────────────────────────────────────────────────────── */

const wait = (ms = 180) => new Promise((r) => setTimeout(r, ms));

/*
   올리기 흉내. 실제 저장소는 큰 파일을 조각으로 나눠 올리고(lib/demoday/resumable.ts)
   얼마나 갔는지 알려 준다. 로그인 없이도 그 화면을 볼 수 있게 2초쯤에 걸쳐 올라가는
   척을 한다.

   파일 이름으로 실패도 흉내 낸다(개발 중에 화면을 확인하는 용도):
     이름에 "끊김"     절반쯤에서 연결이 끊긴다. 다시 올리면 그 자리부터 이어진다.
     이름에 "저장소한도" 저장소가 크기 때문에 거절한다.
*/
const halfway = new Map<string, number>();

async function pretendUpload(
  slot: string,
  file: File,
  onProgress?: (sentBytes: number, totalBytes: number) => void,
  signal?: AbortSignal,
) {
  const key = `${slot}/${file.name}/${file.size}`;
  const total = file.size;
  const from = halfway.get(key) ?? 0;
  const steps = 24;

  if (file.name.includes("저장소한도")) {
    await wait(400);
    throw new StoreError(
      `저장소가 이 크기의 파일을 받지 않았습니다. 제출물은 ${DELIVERABLE_MAX_TEXT} 까지 받기로 했지만, 저장소 요금제의 파일 크기 한도가 그보다 낮게 잡혀 있습니다. 운영진에게 알려 주세요.`,
    );
  }

  for (let i = 0; i <= steps; i += 1) {
    if (signal?.aborted) {
      halfway.delete(key);
      throw new StoreError("올리기를 그만두었습니다");
    }
    const sent = Math.round(from + ((total - from) * i) / steps);
    onProgress?.(sent, total);
    if (file.name.includes("끊김") && from === 0 && sent >= total * 0.45) {
      halfway.set(key, sent);
      throw new StoreError("연결이 끊겨 올리기가 멈췄습니다. 다시 올리면 멈춘 자리부터 이어서 올립니다.");
    }
    await wait(85);
  }
  halfway.delete(key);
}
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

function viewerOf(db: Db, personaId: string): Viewer {
  const person = PEOPLE[personaId];
  const team = db.teams.find((t) => t.members.some((m) => m.profileId === personaId));
  return {
    id: personaId,
    name: person?.name ?? "미리보기",
    isAdmin: STAFF.includes(person?.name ?? ""),
    teamId: team?.id ?? null,
  };
}

const briefOf = (r: Report, db?: Db): ReportBrief => ({
  ...(db
    ? {
        lateSubmit:
          !!r.submittedAt &&
          new Date(r.submittedAt).getTime() >
            new Date(db.rounds.find((o) => o.id === r.roundId)!.dueAt).getTime(),
        lateEdits: (db.versions ?? []).filter((v) => v.reportId === r.id && v.kind === "edit" && v.late).length,
      }
    : {}),
  id: r.id,
  teamId: r.teamId,
  roundId: r.roundId,
  status: r.status,
  submittedAt: r.submittedAt,
  started: r.started,
  viewCount: r.viewCount,
  penaltyWaived: !!r.penaltyWaived,
});

function canRead(db: Db, viewer: Viewer, r: Report) {
  const round = db.rounds.find((o) => o.id === r.roundId)!;
  if (round.publishedAt) return true;
  if (viewer.teamId === r.teamId) return true;
  return (
    r.status === "submitted" && (viewer.isAdmin || round.evaluatorIds.includes(viewer.id))
  );
}

function canEdit(db: Db, viewer: Viewer, r: Report) {
  const round = db.rounds.find((o) => o.id === r.roundId)!;
  if (round.publishedAt || viewer.teamId !== r.teamId) return false;
  // 팀에 속한 운영진은 쓰지 않는다(0038_demoday_staff_read_only.sql 과 같다).
  if (!writesTracker(viewer)) return false;
  /*
     앞 회차의 마감이 지나야 이 회차가 열린다(lib/demoday/time.ts 의 "upcoming").
     평가나 공개와는 상관없다. 열리기 전에는 쓰지도 내지도 못한다 - DB 의 정책과 같다.
  */
  const prev = db.rounds.find((o) => o.number === round.number - 1);
  if (prev && preview.now().getTime() <= new Date(prev.dueAt).getTime()) return false;
  /*
     낸 글도 공개되기 전까지는 고칠 수 있다. 마감 뒤에 고친 것은 버전으로 남고 감점의
     근거가 된다(DB 의 demoday_can_edit_report 는 제출 여부를 보지 않는다). 전에는 여기서
     "낸 글은 마감 뒤에 못 고친다" 로 막아 미리보기만 실제와 달랐다.
  */
  return true;
}

/** 시즌 설정의 기본값. 운영 화면에서 바꾸면 db.settings 가 이것을 덮는다. */
const SETTINGS: SeasonSettings = {
  showRanking: true,
  latePenalty: 0.5,
  lateEditPenalty: 0.5,
  remindHours: [54, 12],
};
const settingsOf = (db: Db): SeasonSettings => ({ ...SETTINGS, ...(db.settings ?? {}) });

/**
 * 선정 구간(이 회차와 바로 앞 회차)의 팀 점수. DB 의 demoday_window_scores 와 같은
 * 셈이다: 글 하나의 점수는 받은 평가의 평균에서 감점을 뺀 값, 팀 점수는 그 평균.
 */
function windowScores(db: Db, round: Round): TeamScore[] {
  // 선정 회차(짝수)는 앞 회차와 묶어 보고, 그렇지 않은 회차는 그 회차만 본다.
  const win = db.rounds.filter(
    (o) => o.number === round.number || (round.isSelection && o.number === round.number - 1),
  );
  const avg = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

  const byReport = new Map<string, number[]>();
  for (const ev of db.evaluations) {
    if (ev.status !== "done") continue;
    const vals = Object.values(ev.scores).filter((v): v is number => typeof v === "number");
    if (vals.length === 0) continue;
    byReport.set(ev.reportId, [...(byReport.get(ev.reportId) ?? []), avg(vals)]);
  }

  const byTeam = new Map<string, { scores: number[]; n: number; pen: number }>();
  for (const [reportId, list] of Array.from(byReport.entries())) {
    const rep = db.reports.find((r) => r.id === reportId);
    const o = rep && win.find((x) => x.id === rep.roundId);
    if (!rep || !o) continue;
    const brief = briefOf(rep, db);
    const set = settingsOf(db);
    const pen = rep.penaltyWaived
      ? 0
      : (brief.lateSubmit ? set.latePenalty : 0) +
        ((brief.lateEdits ?? 0) > 0 ? set.lateEditPenalty : 0);
    const t = byTeam.get(rep.teamId) ?? { scores: [], n: 0, pen: 0 };
    t.scores.push(Math.max(avg(list) - pen, 0));
    t.n += list.length;
    t.pen += pen;
    byTeam.set(rep.teamId, t);
  }

  return Array.from(byTeam.entries()).map(([teamId, t]) => ({
    teamId,
    score: Math.round(avg(t.scores) * 1000) / 1000,
    evaluations: t.n,
    penalty: Math.round(t.pen * 100) / 100,
  }));
}

function roundComplete(db: Db, round: Round) {
  if (round.evaluatorIds.length === 0) return false;
  return round.evaluatorIds.every((eid) =>
    db.reports
      .filter((r) => r.roundId === round.id && r.status === "submitted")
      .filter((r) => !db.teams.find((t) => t.id === r.teamId)!.members.some((m) => m.profileId === eid))
      .every((r) =>
        db.evaluations.some(
          (e) => e.reportId === r.id && e.evaluatorId === eid && e.status === "done",
        ),
      ),
  );
}

/* ─── 지금 들어와 있는 사람(미리보기) ──────────────────────────────────── */

/*
   같은 브라우저의 탭끼리만 안다. 한 탭에서 글을 열어 두고 다른 탭에서 목록을 보면
   얼굴이 뜬다. 실제 것은 Supabase 의 접속 상태다(supabase.ts).

   길은 처음 쓸 때 연다. 이 파일은 실제 화면에서도 함께 불려 오는데, 미리보기를
   쓰지 않는 사람의 브라우저에 채널을 열어 둘 까닭이 없다.
*/
type HereMsg = { k: "at"; tab: string; at: Here | null } | { k: "roll" };

const HERE_TAB = Math.random().toString(36).slice(2);
const NOBODY: Here[] = [];
const hereOthers = new Map<string, Here>();
const hereSubs = new Set<() => void>();
let hereSelf: Here | null = null;
let hereList: Here[] = NOBODY;
let hereBus: BroadcastChannel | null = null;

function hereSay(m: HereMsg) {
  try {
    hereBus?.postMessage(m);
  } catch {
    /* 닫힌 뒤에 온 것은 버린다 */
  }
}

function hereRefresh() {
  const seen = new Set<string>();
  const all = [...Array.from(hereOthers.values()), ...(hereSelf ? [hereSelf] : [])].filter((h) => {
    const key = `${h.teamId}|${h.roundId}|${h.profileId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  hereList = all.length > 0 ? all : NOBODY;
  hereSubs.forEach((fn) => fn());
}

function openHere() {
  if (hereBus || typeof window === "undefined" || !("BroadcastChannel" in window)) return hereBus;
  const bus = new BroadcastChannel("dd-preview-here");
  hereBus = bus;
  bus.onmessage = (e) => {
    const m = e.data as HereMsg;
    if (m.k === "roll") {
      // 방금 들어온 탭이 묻는다. 내가 들어와 있는 글을 다시 말해 준다.
      if (hereSelf) hereSay({ k: "at", tab: HERE_TAB, at: hereSelf });
      return;
    }
    if (m.at) hereOthers.set(m.tab, m.at);
    else hereOthers.delete(m.tab);
    hereRefresh();
  };
  hereSay({ k: "roll" });
  window.addEventListener("pagehide", () => hereSay({ k: "at", tab: HERE_TAB, at: null }));
  return bus;
}

export const previewStore: DemodayStore = {
  watch(onChange) {
    return preview.subscribe(onChange);
  },

  here() {
    return hereList;
  },

  watchHere(onChange) {
    hereSubs.add(onChange);
    openHere();
    return () => {
      hereSubs.delete(onChange);
    };
  },

  enter(at) {
    const mine: Here = { profileId: currentView().persona, teamId: at.teamId, roundId: at.roundId };
    hereSelf = mine;
    openHere();
    hereSay({ k: "at", tab: HERE_TAB, at: mine });
    hereRefresh();
    return () => {
      if (hereSelf !== mine) return;
      hereSelf = null;
      hereSay({ k: "at", tab: HERE_TAB, at: null });
      hereRefresh();
    };
  },

  async overview(): Promise<Overview> {
    await wait();
    const { db, persona } = open();
    return clone({
      season: {
        season: 15,
        title: "NEXT 15기 데모데이",
        concept: "출항(SHIP)",
        startAt: "2026-11-28T00:00:00+09:00",
        eventAt: "2027-01-23T12:30:00+09:00",
        venue: "디캠프 선릉 6층 이벤트홀",
        ...settingsOf(db),
      },
      teams: db.teams,
      rounds: db.rounds,
      board: db.reports.map((r) => briefOf(r, db)),
      people: PEOPLE,
      deliverables: [
        /*
           팀 로고는 세 가지로 받는다(0031). 조합형이 예전의 "logo" 한 줄을 물려받아
           id 와 key 가 그대로다 - 그 줄에 이미 올린 파일이 떨어져 나가지 않는다.
        */
        { id: "d-logo-symbol", key: "logo-symbol", title: "팀 로고 · 심볼", description: "글자 없이 그림만 있는 로고입니다. 명찰과 발표 화면의 팀 표시처럼 작은 자리에 씁니다.", dueAt: null, accept: ["svg", "png", "ai", "pdf"] },
        { id: "d-logo-wordmark", key: "logo-wordmark", title: "팀 로고 · 워드마크", description: "서비스 이름을 글자로만 쓴 로고입니다. 현수막과 안내물처럼 가로로 긴 자리에 씁니다.", dueAt: null, accept: ["svg", "png", "ai", "pdf"] },
        { id: "d-logo", key: "logo", title: "팀 로고 · 조합형", description: "심볼과 워드마크를 함께 놓은 로고입니다. 부스와 발표 자료 표지에 씁니다.", dueAt: null, accept: ["svg", "png", "ai", "pdf"] },
        { id: "d-xbanner", key: "xbanner", title: "X배너 디자인", description: "부스에 세웁니다. 600 x 1800mm 인쇄용 파일로 올려 주세요.", dueAt: null, accept: ["pdf", "ai", "png", "jpg"] },
        // 발표 자료는 중간 발표와 데모데이 발표에 따로 받는다(0041). "deck" 이 데모데이 것이다.
        { id: "d-deck-interim", key: "deck-interim", title: "중간 발표 자료", description: "중간 발표에 쓰는 자료입니다.", dueAt: null, accept: ["pdf", "pptx", "key"] },
        { id: "d-deck", key: "deck", title: "데모데이 발표 자료", description: "데모데이 당일 7분 발표에 쓰는 자료입니다.", dueAt: null, accept: ["pdf", "pptx", "key"] },
      ],
      viewer: viewerOf(db, persona),
    });
  },

  async report(teamId, roundId) {
    await wait(120);
    const { db, persona } = open();
    const r = db.reports.find((x) => x.teamId === teamId && x.roundId === roundId);
    if (!r || !canRead(db, viewerOf(db, persona), r)) return null;
    return clone(r);
  },

  async saveReport(reportId, patch) {
    const { db, persona } = open();
    const r = db.reports.find((x) => x.id === reportId);
    if (!r || !canEdit(db, viewerOf(db, persona), r)) throw new StoreError("지금은 고칠 수 없습니다");
    const wasStarted = r.started;
    const before = r.content;
    const beforeCount = r.charCount;
    const changed = JSON.stringify(before) !== JSON.stringify(patch.content);
    Object.assign(r, patch, {
      started: patch.charCount > 0,
      lastEditedBy: persona,
      updatedAt: preview.now().toISOString(),
    });
    if (changed) keepVersion(db, r, before, beforeCount, persona);
    // 글쇠마다 다른 탭을 깨우지 않는다. 목록에 보이는 상태가 바뀔 때만 알린다.
    commit(db, wasStarted !== r.started);
  },

  async versions(reportId) {
    await wait(120);
    const { db, persona } = open();
    const viewer = viewerOf(db, persona);
    const r = db.reports.find((x) => x.id === reportId);
    if (!r || !canRead(db, viewer, r)) return [];
    // 마감 전의 고친 묶음은 그 팀만 본다. 나머지는 글을 읽을 수 있으면 본다.
    return clone(
      (db.versions ?? []).filter(
        (v) => v.reportId === reportId && (viewer.teamId === r.teamId || v.kind !== "edit" || v.late),
      ),
    );
  },

  async settleDeadline() {
    // open() 이 읽을 때마다 자동 제출을 본다. 여기서는 한 번 읽기만 하면 된다.
    await wait();
    open();
  },

  async submitReport(reportId) {
    await wait();
    const { db, persona } = open();
    const r = db.reports.find((x) => x.id === reportId);
    if (!r || !canEdit(db, viewerOf(db, persona), r)) throw new StoreError("지금은 제출할 수 없습니다");
    // 마감 때 쓴 글이 있었으면 open() 에서 이미 제출로 바뀌었다. 누른 시각으로 덮지 않는다.
    if (r.status === "submitted") return clone(r);
    r.status = "submitted";
    r.submittedAt = preview.now().toISOString();
    r.submittedBy = persona;
    const due = db.rounds.find((o) => o.id === r.roundId)!.dueAt;
    db.versions.push({
      id: `v-${Date.now()}-s`,
      reportId: r.id,
      kind: "submit",
      late: preview.now().getTime() > new Date(due).getTime(),
      content: r.content,
      charCount: r.charCount,
      authorId: persona,
      createdAt: r.submittedAt,
      updatedAt: r.submittedAt,
    });
    commit(db);
    return clone(r);
  },

  async unsubmitReport(reportId) {
    await wait();
    const { db, persona } = open();
    const r = db.reports.find((x) => x.id === reportId);
    const round = r && db.rounds.find((o) => o.id === r.roundId);
    if (!writesTracker(viewerOf(db, persona))) {
      throw new StoreError("운영진은 위클리 트래커를 쓰거나 낼 수 없습니다");
    }
    if (
      !r ||
      !round ||
      viewerOf(db, persona).teamId !== r.teamId ||
      round.publishedAt ||
      preview.now().getTime() > new Date(round.dueAt).getTime()
    ) {
      throw new StoreError("마감이 지나 제출을 취소할 수 없습니다");
    }
    r.status = "draft";
    r.submittedAt = null;
    r.submittedBy = null;
    commit(db);
    return clone(r);
  },

  async updateTeam(teamId, patch) {
    await wait();
    const { db, persona } = open();
    const t = db.teams.find((x) => x.id === teamId);
    if (!t) throw new StoreError("팀을 찾을 수 없습니다");
    // DB 의 정책과 같다: 그 팀 사람과 운영진만 고친다.
    const me = viewerOf(db, persona);
    if (me.teamId !== teamId && !me.isAdmin) throw new StoreError("자기 팀 정보만 고칠 수 있습니다");
    Object.assign(t, patch);
    commit(db);
  },

  async evaluations(roundId) {
    await wait(120);
    const { db, persona } = open();
    const viewer = viewerOf(db, persona);
    const round = db.rounds.find((o) => o.id === roundId);
    if (!round) return [];
    const reps = new Map(db.reports.filter((r) => r.roundId === roundId).map((r) => [r.id, r]));
    return clone(
      db.evaluations.filter((e) => {
        const rep = reps.get(e.reportId);
        if (!rep) return false;
        if (e.evaluatorId === viewer.id) return true;
        if (round.publishedAt) return e.status === "done";
        // 공개 전에는 운영진이라도 자기 팀 글에 달린 평가는 못 본다.
        return viewer.isAdmin && viewer.teamId !== rep.teamId;
      }),
    );
  },

  async saveEvaluation(reportId, patch) {
    const { db, persona } = open();
    const now = preview.now().toISOString();
    // DB 의 정책과 같은 조건이다. 미리보기에서도 막혀야 화면이 그 경우를 다룬다.
    const rep = db.reports.find((r) => r.id === reportId);
    const round = rep && db.rounds.find((o) => o.id === rep.roundId);
    const me = viewerOf(db, persona);
    if (!rep || !round) throw new StoreError("글을 찾을 수 없습니다");
    if (round.publishedAt) throw new StoreError("공개된 회차의 평가는 고칠 수 없습니다");
    if (!round.evaluatorIds.includes(persona)) throw new StoreError("이 회차의 평가자가 아닙니다");
    if (me.teamId === rep.teamId) throw new StoreError("자기 팀 글은 평가하지 않습니다");
    if (rep.status !== "submitted") throw new StoreError("내지 않은 글은 평가할 수 없습니다");
    let ev = db.evaluations.find((e) => e.reportId === reportId && e.evaluatorId === persona);
    if (!ev) {
      ev = {
        id: `ev-${reportId}-${persona}`,
        reportId,
        evaluatorId: persona,
        scores: {},
        comment: "",
        status: "draft",
        completedAt: null,
        updatedAt: now,
      };
      db.evaluations.push(ev);
    }
    ev.scores = patch.scores;
    ev.comment = patch.comment;
    ev.status = patch.done ? "done" : "draft";
    ev.completedAt = patch.done ? now : null;
    ev.updatedAt = now;
    // 자동 공개: 마지막 평가가 끝나는 순간 연다. 동점이면 사람이 골라야 하므로 넘어간다.
    if (patch.done && round.publishMode === "auto" && roundComplete(db, round)) {
      const ranked = windowScores(db, round).sort((a, b) => b.score - a.score);
      const tie = round.isSelection && (!ranked[0] || ranked[1]?.score === ranked[0].score);
      if (!tie) {
        round.publishedAt = now;
        round.publishedBy = persona;
        round.selectedTeamId = round.isSelection ? ranked[0].teamId : null;
      }
    }
    commit(db);
    return clone(ev);
  },

  async scores(roundId) {
    await wait(100);
    const { db, persona } = open();
    const round = db.rounds.find((o) => o.id === roundId);
    if (!round) return [];
    const viewer = viewerOf(db, persona);
    const all = windowScores(db, round);
    // 공개 뒤에는 모두에게(시즌이 순위를 보여주기로 했을 때). 미리보기는 보여주는 설정이다.
    if (round.publishedAt) return all;
    if (!viewer.isAdmin && !round.evaluatorIds.includes(viewer.id)) return [];
    // 공개 전에는 자기 팀 점수를 미리 보지 못한다.
    return all.filter((s) => s.teamId !== viewer.teamId);
  },

  async waivePenalty(reportId, waived) {
    const { db, persona } = open();
    if (!viewerOf(db, persona).isAdmin) throw new StoreError("운영진만 할 수 있습니다");
    const r = db.reports.find((x) => x.id === reportId);
    if (r) r.penaltyWaived = waived;
    commit(db);
  },

  async updateSeason(patch) {
    const { db, persona } = open();
    if (!viewerOf(db, persona).isAdmin) throw new StoreError("운영진만 할 수 있습니다");
    db.settings = { ...(db.settings ?? {}), ...patch };
    commit(db);
  },

  async updateRound(roundId, patch) {
    const { db, persona } = open();
    if (!viewerOf(db, persona).isAdmin) throw new StoreError("운영진만 할 수 있습니다");
    const round = db.rounds.find((o) => o.id === roundId);
    if (!round) throw new StoreError("회차를 찾을 수 없습니다");
    if (round.publishedAt) throw new StoreError("공개된 회차의 마감은 옮길 수 없습니다");
    round.dueAt = patch.dueAt;
    commit(db);
  },

  async mailLog() {
    await wait(120);
    const { db, persona } = open();
    if (!viewerOf(db, persona).isAdmin) return [];
    // 견본: 지난 회차마다 알림 두 번이 나간 것으로 보여준다.
    const now = preview.now().getTime();
    const out: MailLogEntry[] = [];
    for (const round of db.rounds) {
      for (const h of settingsOf(db).remindHours) {
        const at = new Date(round.dueAt).getTime() - h * 3600_000;
        if (at > now) continue;
        out.push({
          id: `m-${round.number}-${h}`,
          roundNumber: round.number,
          kind: `remind-${h}`,
          toEmail: "team@example.com",
          sentAt: new Date(at).toISOString(),
        });
      }
    }
    return out.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  },

  async publishRound(roundId, opts = {}) {
    await wait(300);
    const { db, persona } = open();
    const round = db.rounds.find((o) => o.id === roundId);
    if (!round) throw new StoreError("회차를 찾을 수 없습니다");
    if (!roundComplete(db, round) && !opts.force) {
      throw new StoreError("아직 끝나지 않은 평가가 있습니다");
    }
    let picked = opts.selectedTeamId ?? null;
    if (round.isSelection && !picked) {
      const scores = windowScores(db, round).sort((a, b) => b.score - a.score);
      if (scores.length === 0) throw new StoreError("점수가 없어 선정 팀을 정할 수 없습니다");
      if (scores[1] && scores[1].score === scores[0].score) {
        throw new StoreError("동점입니다. 선정 팀을 골라 주세요");
      }
      picked = scores[0].teamId;
    }
    round.publishedAt = preview.now().toISOString();
    round.publishedBy = persona;
    round.selectedTeamId = round.isSelection ? picked : null;
    round.selectionNote = opts.note?.trim() || null;
    commit(db);
    return clone(round);
  },

  async setEvaluators(roundId, profileIds) {
    const { db } = open();
    const round = db.rounds.find((o) => o.id === roundId);
    if (round) round.evaluatorIds = profileIds;
    commit(db);
  },

  async setPublishMode(roundId, mode) {
    const { db } = open();
    const round = db.rounds.find((o) => o.id === roundId);
    if (round) round.publishMode = mode;
    commit(db);
  },

  async comments(reportId) {
    await wait(100);
    const { db, persona } = open();
    const viewer = viewerOf(db, persona);
    const r = db.reports.find((x) => x.id === reportId);
    if (!r) return [];
    return clone(
      db.comments.filter(
        (c) => c.reportId === reportId && (c.scope === "all" || viewer.teamId === r.teamId),
      ),
    );
  },

  async addComment(input) {
    const { db, persona } = open();
    // DB 의 정책과 같다: 공개 전에는 팀 안에서만, 전체 공개 댓글은 공개 뒤에만.
    const rep = db.reports.find((x) => x.id === input.reportId);
    const round = rep && db.rounds.find((o) => o.id === rep.roundId);
    const me = viewerOf(db, persona);
    if (!rep || !round) throw new StoreError("글을 찾을 수 없습니다");
    if (!input.body.trim()) throw new StoreError("내용을 적어 주세요");
    if (input.scope === "team" && me.teamId !== rep.teamId) {
      throw new StoreError("팀 댓글은 그 팀만 쓸 수 있습니다");
    }
    if (input.scope === "all" && !round.publishedAt) {
      throw new StoreError("공개되기 전에는 팀 안에서만 댓글을 씁니다");
    }
    const c: Comment = {
      id: `c-${Date.now()}`,
      reportId: input.reportId,
      parentId: input.parentId ?? null,
      authorId: persona,
      scope: input.scope,
      section: input.section ?? null,
      body: input.body,
      deletedAt: null,
      createdAt: preview.now().toISOString(),
    };
    db.comments.push(c);
    commit(db);
    return clone(c);
  },

  async removeComment(commentId) {
    const { db, persona } = open();
    const c = db.comments.find((x) => x.id === commentId);
    if (!c) return;
    const me = viewerOf(db, persona);
    if (c.authorId !== persona && !me.isAdmin) throw new StoreError("내가 쓴 댓글만 지울 수 있습니다");
    c.deletedAt = preview.now().toISOString();
    commit(db);
  },

  async markViewed(reportId) {
    const { db, persona } = open();
    const r = db.reports.find((x) => x.id === reportId);
    const round = r && db.rounds.find((o) => o.id === r.roundId);
    if (r && round?.publishedAt && viewerOf(db, persona).teamId !== r.teamId) {
      r.viewCount += 1;
      commit(db);
    }
  },

  async submissions() {
    await wait(100);
    const { db, persona } = open();
    const viewer = viewerOf(db, persona);
    return clone(db.submissions.filter((s) => viewer.isAdmin || s.teamId === viewer.teamId));
  },

  async addSubmission({ deliverableId, teamId, file, note, onProgress, signal }) {
    {
      const { db, persona } = open();
      // DB 의 정책과 같다: 자기 팀 것만 올린다. 올리기 전에 가른다.
      if (viewerOf(db, persona).teamId !== teamId) {
        throw new StoreError("자기 팀의 제출물만 올릴 수 있습니다");
      }
    }
    await pretendUpload(`${teamId}/${deliverableId}`, file, onProgress, signal);
    const { db, persona } = open();
    const s: Submission = {
      id: `s-${Date.now()}`,
      deliverableId,
      teamId,
      path: URL.createObjectURL(file),
      fileName: file.name,
      sizeBytes: file.size,
      mime: file.type || null,
      note: note ?? null,
      uploadedBy: persona,
      createdAt: preview.now().toISOString(),
    };
    db.submissions.push(s);
    commit(db);
    return clone(s);
  },

  async submissionUrl(submission) {
    // 견본에는 실제 파일이 없다. 새로 고친 뒤의 blob 주소도 끊어져 있다.
    if (submission.path.startsWith("sample:")) {
      throw new StoreError("견본 파일이라 받을 수 없습니다");
    }
    return submission.path;
  },

  async uploadFile(file) {
    await wait(500);
    return { url: URL.createObjectURL(file), name: file.name, size: file.size };
  },

  ownsFile: (url) => url.startsWith("blob:"),
};
