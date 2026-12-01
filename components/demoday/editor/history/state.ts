import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";

import { DOCK } from "styles/demoday/history";

/**
 * 버전 기록이 열려 있는가, 어느 버전을 보고 있는가.
 *
 * 주소에 적는다(?h=...). 화면 안의 값으로만 쥐고 있으면 뒤로 가기가 기록을 닫지
 * 않고 트래커 밖으로 나가 버린다. 휴대폰에서는 아래에서 올라온 시트를 뒤로 가기로
 * 닫는 것이 버릇이라, 그 한 번에 쓰던 글을 떠나게 된다. 주소에 두면 뒤로 가기가
 * 기록만 닫고, 새로 고쳐도 보던 버전이 그대로 열린다.
 *
 *   ?h=list    기록이 열려 있고, 지금 글을 보고 있다
 *   ?h=late    마감 뒤에 고친 것 가운데 가장 최근 것을 보려 한다(목록이 오면 그 번호로 바뀐다)
 *   ?h=<번호>  그 버전을 보고 있다
 *
 * 페이지는 바뀌지 않는다(shallow). 쓰는 화면이 다시 세워지면 함께 쓰던 연결이 끊긴다.
 */

const LIST = "list";
const LATE = "late";

/** 목록이 글 옆에 서 있는 폭인가. 그 폭에서는 목록을 접고 펴는 일이 없다. */
export const isDocked = () =>
  typeof window !== "undefined" && window.matchMedia(DOCK.replace("@media ", "")).matches;

export type HistoryState = {
  /** 기록이 열려 있는가. */
  open: boolean;
  /** 보고 있는 버전. null 이면 지금 글이다. */
  picked: string | null;
  /** 마감 뒤에 고친 것을 찾아서 열어 달라는 요청이 걸려 있는가. */
  wantLate: boolean;
  /** 지금 글 대신 버전을 보여주고 있는가(목록을 기다리는 중도 포함). */
  viewing: boolean;
  /** 좁은 폭에서 목록이 떠 있는가. 넓은 폭에서는 늘 서 있으므로 보지 않는다. */
  listShown: boolean;
  show: (opts?: { late?: boolean }) => void;
  pick: (id: string | null) => void;
  openList: () => void;
  closeList: () => void;
  close: () => void;
  /** 기록을 여는 단추. 닫히면 초점이 여기로 돌아온다. */
  buttonRef: React.RefObject<HTMLButtonElement>;
};

export function useHistoryState(): HistoryState {
  const router = useRouter();
  const raw = router.query.h;
  const h = typeof raw === "string" ? raw : undefined;

  const open = h !== undefined;
  const wantLate = h === LATE;
  const picked = open && h !== LIST && h !== LATE ? (h as string) : null;
  const viewing = open && (picked !== null || wantLate);

  /** 버전을 보는 중에 "다른 버전" 으로 목록을 다시 펼쳤는가. */
  const [reopened, setReopened] = useState(false);
  // 고른 것이 없으면 목록이 떠 있어야 한다. 그렇지 않으면 화면에 기록이 아무것도 없다.
  const listShown = open && (reopened || (picked === null && !wantLate));

  /** 우리가 주소를 한 칸 쌓아서 열었는가. 그랬다면 닫을 때 그 칸을 되돌린다. */
  const pushed = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const go = useCallback(
    (value: string | null, method: "push" | "replace") => {
      const query: Record<string, string | string[] | undefined> = { ...router.query };
      if (value === null) delete query.h;
      else query.h = value;
      void router[method]({ pathname: router.pathname, query }, undefined, {
        shallow: true,
        scroll: false,
      });
    },
    [router],
  );

  const show = useCallback(
    (opts?: { late?: boolean }) => {
      pushed.current = true;
      setReopened(false);
      go(opts?.late ? LATE : LIST, "push");
    },
    [go],
  );

  const close = useCallback(() => {
    setReopened(false);
    if (pushed.current) {
      pushed.current = false;
      router.back();
    } else {
      // 주소로 바로 들어온 경우(새로 고침, 받은 링크). 되돌릴 칸이 없으니 주소만 고친다.
      go(null, "replace");
    }
  }, [go, router]);

  const pick = useCallback(
    (id: string | null) => {
      // 좁은 폭에서 "지금 글" 을 고르는 것은 기록을 닫는 것과 같다. 목록이 접히면 남는 것이 없다.
      if (id === null && !isDocked()) {
        close();
        return;
      }
      setReopened(false);
      // 버전을 옮겨 다닐 때는 주소를 쌓지 않는다. 뒤로 가기 한 번이면 기록이 닫혀야 한다.
      go(id ?? LIST, "replace");
    },
    [go, close],
  );

  const openList = useCallback(() => setReopened(true), []);

  const closeList = useCallback(() => {
    // 보고 있는 버전이 있으면 목록만 접는다. 없으면 기록 자체를 닫는다.
    if (picked !== null || wantLate) setReopened(false);
    else close();
  }, [picked, wantLate, close]);

  // 닫히면(단추로든 뒤로 가기로든) 열었던 단추로 초점을 돌려준다.
  const was = useRef(open);
  useEffect(() => {
    if (was.current && !open) {
      pushed.current = false;
      setReopened(false);
      buttonRef.current?.focus({ preventScroll: true });
    }
    was.current = open;
  }, [open]);

  return {
    open,
    picked,
    wantLate,
    viewing,
    listShown,
    show,
    pick,
    openList,
    closeList,
    close,
    buttonRef,
  };
}
