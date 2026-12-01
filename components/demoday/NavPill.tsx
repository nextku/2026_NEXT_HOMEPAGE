import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import * as S from "styles/demoday/shell";

/**
 * 지금 탭을 알리는 흰 면. 탭을 옮기면 그 자리로 미끄러져 간다.
 *
 * 탭마다 자기 배경을 켜고 끄면 "여기가 꺼지고 저기가 켜진" 것으로 보인다. 면
 * 하나가 옮겨 가면 "내가 저리로 갔다" 로 읽힌다. 누른 순간에 움직이기 시작하므로
 * 다음 화면을 받는 동안에도 화면이 반응하고 있다.
 *
 * 자리는 탭의 실제 크기를 재서 정한다. 탭의 글자 수가 달라 너비가 제각각이다.
 */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Box = { x: number; y: number; w: number; h: number };

export function usePill(activeKey: string | null) {
  const host = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  // 처음 자리를 잡을 때는 미끄러지지 않는다. 왼쪽 끝에서 날아오면 안 된다.
  const [settled, setSettled] = useState(false);

  const measure = useCallback(() => {
    const el = host.current;
    if (!el) return;
    const tab = activeKey
      ? Array.from(el.querySelectorAll<HTMLElement>("[data-tab]")).find(
          (t) => t.dataset.tab === activeKey,
        )
      : null;
    setBox(
      tab ? { x: tab.offsetLeft, y: tab.offsetTop, w: tab.offsetWidth, h: tab.offsetHeight } : null,
    );
  }, [activeKey]);

  useIsoLayoutEffect(measure, [measure]);

  useEffect(() => {
    const el = host.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // 서체가 늦게 뜨거나 창 폭이 바뀌면 탭 너비가 달라진다.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    if (!box || settled) return;
    const id = window.requestAnimationFrame(() => setSettled(true));
    return () => window.cancelAnimationFrame(id);
  }, [box, settled]);

  const pill = (
    <S.Pill
      aria-hidden
      $move={settled}
      style={
        box
          ? { transform: `translate3d(${box.x}px, ${box.y}px, 0)`, width: box.w, height: box.h, opacity: 1 }
          : { opacity: 0 }
      }
    />
  );

  return { host, pill };
}
