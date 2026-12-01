import React, { useEffect, useRef, useState } from "react";

import { DUR } from "styles/demoday/motion";
import * as U from "styles/members/ui";

/**
 * 자리 표시에서 내용으로 겹쳐 넘어간다.
 *
 * 읽는 동안에는 자리 표시만 있고, 내용이 오면 내용이 옅은 데서 나타나는 동안
 * 자리 표시가 그 위에서 옅어진다. 둘을 그냥 바꿔 끼우면 화면이 한 번 깜빡인다
 * (DESIGN.md 10: "자리 표시에서 내용으로 겹쳐 넘어간다").
 *
 * 자리 표시는 150ms 뒤에 나타난다. 그 안에 내용이 오면 끝내 보이지 않는다.
 * 처음부터 내용이 있던 경우(다시 그리기)에는 아무것도 움직이지 않는다.
 */
export default function Swap({
  ready,
  skeleton,
  children,
}: {
  ready: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  // 처음 그릴 때 이미 준비돼 있었으면 넘어가는 움직임이 필요 없다.
  const waited = useRef(!ready);
  const [ghost, setGhost] = useState<"none" | "in" | "out">("none");

  useEffect(() => {
    if (!ready) {
      waited.current = true;
      setGhost("none");
      return;
    }
    if (!waited.current) return;
    waited.current = false;
    setGhost("in");
    // 한 번 그린 뒤에 옅어지기 시작해야 전환이 걸린다.
    const start = window.requestAnimationFrame(() => setGhost("out"));
    const end = window.setTimeout(() => setGhost("none"), DUR.pop + 60);
    return () => {
      window.cancelAnimationFrame(start);
      window.clearTimeout(end);
    };
  }, [ready]);

  if (!ready) {
    return <U.SwapHold aria-busy="true">{skeleton}</U.SwapHold>;
  }

  return (
    <U.SwapWrap>
      {ghost === "none" ? children : <U.SwapBody>{children}</U.SwapBody>}
      {ghost !== "none" && (
        <U.SwapGhost aria-hidden data-out={ghost === "out" ? "" : undefined}>
          {skeleton}
        </U.SwapGhost>
      )}
    </U.SwapWrap>
  );
}
