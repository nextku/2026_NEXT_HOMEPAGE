/**
 * 글 목록과 글 머리가 함께 쓰는 글귀.
 */

/**
 * 마감을 읽는 사람의 말로. 채용 글에서 가장 먼저 알아야 하는 것은 "아직 낼 수
 * 있는가" 다. 날짜만 적으면 오늘과 견줘 보는 일이 읽는 사람 몫이 된다.
 *
 * 날짜는 그 사람의 달력 기준이다(자정에 넘어간다). "2026-12-20" 을 Date 에
 * 그대로 넣으면 UTC 자정으로 읽혀 하루가 어긋나므로 숫자로 풀어서 만든다.
 */
export function deadlineText(deadline: string): { text: string; over: boolean } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline);
  if (!m) return null;
  const [, y, mo, d] = m.map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const due = new Date(y, mo - 1, d).getTime();
  const left = Math.round((due - today) / 86_400_000);

  if (left < 0) return { text: "마감됨", over: true };
  if (left === 0) return { text: "오늘 마감", over: false };
  if (left <= 7) return { text: `마감 ${left}일 전`, over: false };
  return { text: `${mo}월 ${d}일 마감`, over: false };
}

/** 게시판에서 마지막으로 보던 주소. 글에서 돌아갈 때 고른 판이 풀리지 않게 적어 둔다. */
const BOARD_KEY = "nextku_board_path";

export function rememberBoard(path: string) {
  try {
    window.sessionStorage.setItem(BOARD_KEY, path);
  } catch {
    /* 적어 두지 못하면 전체 목록으로 돌아갈 뿐이다 */
  }
}

export function lastBoard() {
  try {
    const v = window.sessionStorage.getItem(BOARD_KEY);
    // 우리 주소만 받는다. 저장소의 값은 누가 바꿔 놓을 수도 있다.
    return v && /^\/members(\?board=[a-z0-9_-]+)?$/i.test(v) ? v : "/members";
  } catch {
    return "/members";
  }
}
