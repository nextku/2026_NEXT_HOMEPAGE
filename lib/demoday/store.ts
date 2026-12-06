import type {
  Comment,
  Evaluation,
  Here,
  MailLogEntry,
  Overview,
  Report,
  ReportContent,
  Round,
  Scores,
  SeasonSettings,
  SectionKey,
  Submission,
  Team,
  TeamScore,
  Version,
} from "./types";

/**
 * 화면이 자료를 읽고 쓰는 창구.
 *
 * 구현이 둘이다. 실제 것은 Supabase 를 부르고(lib/demoday/supabase.ts), 미리보기
 * 것은 브라우저 안에서만 돈다(lib/demoday/preview.ts). 화면은 이 모양만 알고
 * 어느 쪽인지 모른다 - 그래서 DB 가 준비되기 전에도, 로그인 없이도 모든 화면과
 * 역할을 열어 확인할 수 있다.
 *
 * 실패는 던진다. 삼키고 빈 값을 돌려주면 "댓글이 없는 것처럼 보이는데 사실은
 * 쿼리가 실패한" 일이 되풀이된다(lib/community.ts 에 적어 둔 사고).
 */
export interface DemodayStore {
  /**
   * 다른 사람이 무언가 바꿨을 때 부른다. 화면은 이 신호를 받으면 읽어 둔 것을
   * 다시 읽는다. 신호에는 내용이 없다 - 내용은 각자 권한대로 다시 읽어야 한다.
   */
  watch(onChange: () => void): () => void;

  /**
   * 지금 글을 쓰는 자리에 들어와 있는 사람들. 바뀌지 않았으면 같은 배열을 돌려준다.
   * 여섯 팀 목록이 팀마다 얼굴로 보여준다.
   */
  here(): Here[];
  watchHere(onChange: () => void): () => void;
  /** 내가 이 글을 쓰는 자리에 들어왔다고 알린다. 돌려준 함수를 부르면 내린다. */
  enter(at: { teamId: string; roundId: string }): () => void;

  overview(): Promise<Overview>;

  /** 읽을 권한이 없으면 null. */
  report(teamId: string, roundId: string): Promise<Report | null>;
  saveReport(
    reportId: string,
    patch: { content: ReportContent; excerpt: string; charCount: number },
  ): Promise<void>;
  /** 버전 기록. 오래된 것부터. 마감 전의 고친 묶음은 그 팀에게만 온다. */
  versions(reportId: string): Promise<Version[]>;
  submitReport(reportId: string): Promise<Report>;
  unsubmitReport(reportId: string): Promise<Report>;
  /**
   * 마감이 지났는데 작성 중으로 남은 글을 서버가 살펴보게 한다. 마감 때 쓴 글이
   * 있었다면 그 글이 제출로 바뀐다(자동 제출). 살펴보기가 끝나면 풀린다 - 바뀌었는지는
   * 글을 다시 읽어 안다. 같은 글로 잇달아 불러도 서버는 한 번만 부른다.
   */
  settleDeadline(reportId: string): Promise<void>;

  updateTeam(
    teamId: string,
    patch: Partial<Pick<Team, "name" | "serviceName" | "tagline" | "logoUrl" | "links">>,
  ): Promise<void>;

  evaluations(roundId: string): Promise<Evaluation[]>;
  saveEvaluation(
    reportId: string,
    patch: { scores: Scores; comment: string; done: boolean },
  ): Promise<Evaluation>;
  scores(roundId: string): Promise<TeamScore[]>;
  publishRound(
    roundId: string,
    opts?: { selectedTeamId?: string | null; note?: string; force?: boolean },
  ): Promise<Round>;
  setEvaluators(roundId: string, profileIds: string[]): Promise<void>;
  /** 사정이 있는 글의 자동 감점을 빼거나 되돌린다. 운영진만. */
  waivePenalty(reportId: string, waived: boolean): Promise<void>;

  /* 운영 설정. 아래 셋은 운영진만 쓴다. */
  updateSeason(patch: Partial<SeasonSettings>): Promise<void>;
  /** 마감을 옮긴다. 공개된 회차는 옮기지 못한다. */
  updateRound(roundId: string, patch: { dueAt: string }): Promise<void>;
  /** 보낸 알림 메일. 새것부터. */
  mailLog(): Promise<MailLogEntry[]>;
  setPublishMode(roundId: string, mode: Round["publishMode"]): Promise<void>;

  comments(reportId: string): Promise<Comment[]>;
  addComment(input: {
    reportId: string;
    body: string;
    scope: Comment["scope"];
    parentId?: string | null;
    section?: SectionKey | null;
  }): Promise<Comment>;
  removeComment(commentId: string): Promise<void>;
  markViewed(reportId: string): Promise<void>;

  submissions(): Promise<Submission[]>;
  addSubmission(input: {
    deliverableId: string;
    teamId: string;
    file: File;
    note?: string;
    /**
     * 얼마나 올라갔는지. 큰 파일은 조각이 갈 때마다, 작은 파일은 끝에 한 번 부른다.
     * 한 번도 부르지 않을 수 있다(작은 파일이 올라가는 동안) - 그때 화면은 "올리는 중" 만 말한다.
     */
    onProgress?: (sentBytes: number, totalBytes: number) => void;
    /** 올리는 중에 그만둘 때. 그만두면 서버에 올라간 조각도 지운다. 제출 기록은 남지 않는다. */
    signal?: AbortSignal;
  }): Promise<Submission>;
  /** 받을 수 있는 주소. 비공개 보관함이라 잠깐만 유효하다. */
  submissionUrl(submission: Submission): Promise<string>;

  /** 글에 넣는 사진·파일. 올린 뒤의 주소를 돌려준다. */
  uploadFile(file: File): Promise<{ url: string; name: string; size: number }>;
  /**
   * 이 주소가 우리 저장소에 올린 파일인가. 붙여넣은 글에 딸려 온 사진이 남의
   * 서버 것이면 우리 쪽으로 옮겨와야 해서 가려낸다.
   */
  ownsFile(url: string): boolean;
}

/** 저장소가 던지는 오류. 화면이 그대로 보여줄 수 있는 우리말 문장을 담는다. */
export class StoreError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "StoreError";
  }
}
