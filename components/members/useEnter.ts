import { useEffect, useState } from "react";

/**
 * 목록이 처음 나타날 때만 차례로 올라오게 하는 표시.
 *
 * shown 이 처음 참이 된 뒤 한 번의 움직임이 끝날 때까지만 data-enter 를 준다.
 * 그 뒤에 목록이 다시 그려져도(판을 바꿈, 새로 받음) 붙지 않는다.
 *
 *   <B.Feed {...enter}> ... </B.Feed>     // styles 쪽은 U.enter 를 섞는다
 */
export function useEnter(shown: boolean) {
  const [state, setState] = useState<"before" | "on" | "done">("before");

  useEffect(() => {
    if (!shown || state !== "before") return;
    setState("on");
    // 여덟 줄이 42ms 간격으로 올라오고 한 줄이 460ms 걸린다. 넉넉히 기다린 뒤 뗀다.
    const t = window.setTimeout(() => setState("done"), 1100);
    return () => window.clearTimeout(t);
    // state 는 넣지 않는다. 표시를 떼는 타이머가 state 가 바뀔 때 지워지면 안 된다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  // 처음 보이는 그 그림에 이미 붙어 있어야 한다. 한 박자 늦으면 줄이 떴다가 다시 올라온다.
  const on = state === "on" || (shown && state === "before");
  return { "data-enter": on ? "" : undefined } as const;
}
