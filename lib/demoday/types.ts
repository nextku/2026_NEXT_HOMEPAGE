import type { JSONContent } from "@tiptap/react";

/**
 * 데모데이 작업 공간의 자료 모양.
 *
 * DB 는 snake_case 인데 화면은 camelCase 로 쓴다. 변환은 lib/demoday/supabase.ts
 * 한 곳에서만 하고, 화면은 여기 적힌 모양만 안다. 미리보기 저장소도 같은 모양을
 * 돌려주므로 화면은 자료가 어디서 왔는지 모른다.
 */

/**
 * 트래커의 다섯 항목. 노션 양식의 01~05 를 옮긴 것이다.
 *
 * 말은 "쓰는 날" 을 기준으로 한다. 트래커는 금요일 밤, 한 주를 마무리하며 쓴다. 그때
 * 방금 보낸 주는 "이번 주" 이고 앞으로 할 일은 "다음 주" 다. 처음에는 노션 양식대로
 * "지난주 / 이번 주" 로 적었는데, 마감 날에 읽으면 "지난주" 가 그 전 주로 읽혀 헷갈린다고
 * 대표가 짚었다(2026-12-02). 평가 기준(아래 CRITERIA)도 같은 기준으로 말한다.
 */
export const SECTIONS = [
  {
    key: "done",
    no: "01",
    title: "이번 주의 실행과 결정",
    hint: "이번 주에 무엇을 했고 무엇을 정했는지 적어 주세요. 숫자가 있으면 숫자로 적습니다.",
  },
  {
    key: "lesson",
    no: "02",
    title: "이번 주의 레슨런",
    hint: "해 보고 알게 된 것, 생각과 달랐던 것을 적어 주세요.",
  },
  {
    key: "kpi",
    no: "03",
    title: "이번 주 달성한 정량 KPI",
    hint: "목표와 실제 숫자를 나란히 적어 주세요. 예: 사전 신청 37명 (목표 50명)",
  },
  {
    key: "plan",
    no: "04",
    title: "다음 주의 실행 계획",
    hint: "다음 주에 할 일을 적어 주세요. 이번 주에 알게 된 것과 이어지면 좋습니다.",
  },
  {
    key: "help",
    no: "05",
    title: "현재 도움이 필요한 부분",
    hint: "운영진이나 다른 팀에게 부탁할 것을 적어 주세요. 없으면 비워 둡니다.",
  },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

/** 평가 기준 네 가지. 노션 "작성 및 평가 기준" 의 문장을 그대로 쓴다. */
export const CRITERIA = [
  { key: "numbers", label: "숫자", ask: "이번 주 실행한 내용을 구체적인 숫자로 작성했는가" },
  { key: "honesty", label: "솔직함", ask: "목표를 달성하지 못한 부분도 솔직하게 기록했는가" },
  { key: "cause", label: "원인 분석", ask: "문제의 원인을 분석했는가" },
  { key: "plan", label: "다음 계획", ask: "원인 분석을 바탕으로 다음 주 실행 계획을 수립했는가" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];

/** 점수 네 칸. 낱말로 고르게 한다 - 숫자만 주면 3 이 좋은 건지 나쁜 건지 사람마다 다르다. */
export const SCORE_STEPS = [
  { value: 1, label: "없음" },
  { value: 2, label: "부족" },
  { value: 3, label: "충분" },
  { value: 4, label: "뛰어남" },
] as const;

export type Season = {
  season: number;
  title: string;
  concept: string | null;
  /** 준비 기간이 시작된 날. 표지의 눈금자가 여기서 시작한다. */
  startAt: string;
  eventAt: string;
  venue: string | null;
  remindHours: number[];
  showRanking: boolean;
  /** 지각 제출 · 마감 뒤 수정에 자동으로 빼는 점수(4점 만점 기준). */
  latePenalty: number;
  lateEditPenalty: number;
};

export type TeamMember = {
  id: string;
  profileId: string | null;
  name: string;
  isLead: boolean;
};

export type Team = {
  id: string;
  number: number;
  name: string | null;
  serviceName: string | null;
  tagline: string | null;
  logoUrl: string | null;
  links: { label: string; url: string }[];
  members: TeamMember[];
};

export type Round = {
  id: string;
  number: number;
  dueAt: string;
  isSelection: boolean;
  publishMode: "manual" | "auto";
  publishedAt: string | null;
  publishedBy: string | null;
  selectedTeamId: string | null;
  selectionNote: string | null;
  evaluatorIds: string[];
};

export type ReportStatus = "draft" | "submitted";

/** 누구나 보는 한 줄. 본문은 없다. */
export type ReportBrief = {
  id: string;
  teamId: string;
  roundId: string;
  status: ReportStatus;
  submittedAt: string | null;
  /** 한 글자라도 썼는가. 남의 팀이 얼마나 썼는지까지는 알려주지 않는다. */
  started: boolean;
  viewCount: number;
  /** 마감을 넘겨 냈는가. */
  lateSubmit?: boolean;
  /** 마감 뒤에 고친 묶음 수. 내용은 없고 횟수만 모두에게 보인다. */
  lateEdits?: number;
  /** 운영진이 감점을 빼 주었는가. */
  penaltyWaived?: boolean;
};

export type ReportContent = Partial<Record<SectionKey, JSONContent>>;

export type Report = ReportBrief & {
  content: ReportContent;
  excerpt: string | null;
  charCount: number;
  submittedBy: string | null;
  lastEditedBy: string | null;
  updatedAt: string;
};

/**
 * 글의 한 버전.
 *
 *   deadline  마감 순간의 글. 누르지 않아 자동으로 제출된 글은 이것이 곧 낸 글이다
 *   submit    제출한 순간의 글
 *   edit      고친 묶음. 같은 사람이 이어서 고친 것은 하나로 묶인다
 *
 * late 가 참이면 마감 뒤에 생긴 것이다. 평가에서 감점의 근거가 된다.
 */
export type Version = {
  id: string;
  reportId: string;
  kind: "deadline" | "submit" | "edit";
  late: boolean;
  content: ReportContent;
  charCount: number;
  authorId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Scores = Partial<Record<CriterionKey, number>>;

export type Evaluation = {
  id: string;
  reportId: string;
  evaluatorId: string;
  scores: Scores;
  comment: string;
  status: "draft" | "done";
  completedAt: string | null;
  updatedAt: string;
};

export type Comment = {
  id: string;
  reportId: string;
  parentId: string | null;
  authorId: string;
  scope: "team" | "all";
  section: SectionKey | null;
  body: string;
  deletedAt: string | null;
  createdAt: string;
};

export type Deliverable = {
  id: string;
  key: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  accept: string[];
};

export type Submission = {
  id: string;
  deliverableId: string;
  teamId: string;
  path: string;
  fileName: string;
  sizeBytes: number;
  mime: string | null;
  note: string | null;
  uploadedBy: string | null;
  createdAt: string;
};

export type Person = {
  id: string;
  name: string;
  /** "15기 운영진" 처럼 이름 앞에 붙이는 말. 없을 수 있다. */
  label: string | null;
  /** 운영진인가. 평가자를 고르는 목록에서 먼저 보인다. */
  staff?: boolean;
  /*
     아래 셋은 프로필 카드에 쓴다. 승인된 학회원끼리만 읽을 수 있고(0030),
     그 마이그레이션이 적용되기 전에는 비어 있다. 비어 있으면 카드는 그 줄을 뺀다.
  */
  email?: string | null;
  department?: string | null;
  /** 구글로 로그인한 사람의 프로필 사진. https 주소만 온다. */
  avatarUrl?: string | null;
};

export type TeamScore = {
  teamId: string;
  /** 감점을 뺀 뒤의 점수. */
  score: number;
  evaluations: number;
  /** 지각 제출 · 마감 뒤 수정으로 자동으로 빠진 점수의 합. */
  penalty?: number;
};

/** 운영진이 바꿀 수 있는 시즌 설정. */
export type SeasonSettings = Pick<
  Season,
  "showRanking" | "latePenalty" | "lateEditPenalty" | "remindHours"
>;

/** 보낸 알림 메일 한 줄. 운영진만 본다. */
export type MailLogEntry = {
  id: string;
  roundNumber: number;
  /** remind-54 · remind-1 · submit-t3 · review-request · published 같은 값. */
  kind: string;
  toEmail: string;
  sentAt: string;
};

/** 지금 보고 있는 사람. */
export type Viewer = {
  id: string;
  name: string;
  isAdmin: boolean;
  /** 속한 팀. 운영진 가운데 팀이 없는 사람은 null. */
  teamId: string | null;
};

/**
 * 위클리 트래커를 쓰는 사람인가.
 *
 * 팀에 속한 운영진은 자기 팀 글을 읽기만 한다. 글은 운영진이 아닌 팀원이 쓰고 낸다
 * (대표가 정함, 2026-12-07). 막는 것은 DB 다(0038_demoday_staff_read_only.sql 의
 * demoday_can_edit_report). 화면은 같은 규칙으로 쓰는 길을 보여주지 않을 뿐이다.
 */
export function writesTracker(viewer: Pick<Viewer, "isAdmin">) {
  return !viewer.isAdmin;
}

/**
 * 지금 글을 쓰는 자리에 들어와 있는 사람 한 명.
 *
 * 누가 어느 팀의 몇 회차 글에 들어와 있는지만 말한다. 글의 내용도 커서 자리도
 * 싣지 않는다. 승인된 학회원 모두에게 보인다(대표가 정함, 2026-12-06).
 */
export type Here = { profileId: string; teamId: string; roundId: string };

/** 허브가 한 번에 읽는 것. */
export type Overview = {
  season: Season;
  teams: Team[];
  rounds: Round[];
  board: ReportBrief[];
  people: Record<string, Person>;
  deliverables: Deliverable[];
  viewer: Viewer;
};
