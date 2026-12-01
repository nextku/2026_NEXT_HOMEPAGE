/**
 * 버전 기록.
 *
 * 글 옆에 서는 목록(HistoryPanel)과, 글의 자리에 들어오는 고른 버전(HistoryView),
 * 그리고 둘이 나눠 쓰는 상태(useHistoryState) 셋으로 이루어져 있다.
 *
 * 처음에는 화면 전체를 덮는 층 하나였다. 기록을 보려면 쓰던 글을 떠나야 해서
 * 2026-12-02 에 지금 모양으로 바꿨다. 부르는 화면은 이렇게 쓴다.
 *
 *   const history = useHistoryState();
 *   <HistoryPanel state={history} ... />          목록. 열려 있을 때만 그려진다
 *   <HistoryView state={history} ... />           고른 버전. 보고 있을 때만 그려진다
 *   <div hidden={history.viewing}>지금 글</div>    쓰는 화면은 숨기기만 한다
 *
 * 쓰는 화면을 숨기기만 하고 걷어내지 않는 이유: 걷어내면 함께 쓰던 연결이 끊기고,
 * 돌아왔을 때 남의 커서와 쓰던 자리를 잃는다.
 */
export { default as HistoryPanel } from "./history/Panel";
export { default as HistoryView } from "./history/View";
export { useHistoryState, type HistoryState } from "./history/state";
