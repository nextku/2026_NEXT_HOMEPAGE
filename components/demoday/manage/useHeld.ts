import { useCallback, useEffect, useState } from "react";

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * 방금 저장한 값을, 다시 읽어 온 값이 따라올 때까지 쥐고 보여준다.
 *
 * 저장이 끝난 직후에도 화면의 자료는 잠깐 옛 값일 수 있다. 저장하면 "바뀌었다"
 * 는 신호가 돌고 그 신호가 전체를 다시 읽게 하는데, 그 읽기가 내가 방금 시작한
 * 읽기를 밀어내기 때문이다(SWR 은 뒤에 온 변경 이전에 시작한 응답을 버린다).
 * 그 사이에 값이 옛것으로 돌아갔다가 다시 바뀌면 저장이 안 된 것처럼 보인다.
 *
 * 따라오면 놓는다. 서버가 값을 다르게 다듬어 끝내 같아지지 않는 경우를 위해
 * 4초 뒤에는 무조건 놓고 읽어 온 값을 믿는다.
 */
export function useHeld<T>(
  actual: T,
  /** 같은 값인가. 시각처럼 적는 꼴이 달라도 같은 것일 수 있는 값에 쓴다. */
  same: (a: T, b: T) => boolean = sameJson,
): [T, (value: T) => void, () => void] {
  const [held, setHeld] = useState<{ value: T } | null>(null);

  useEffect(() => {
    if (held && same(held.value, actual)) setHeld(null);
    // same 은 부를 때마다 새 함수일 수 있다. 값이 바뀔 때만 다시 본다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held, actual]);

  useEffect(() => {
    if (!held) return;
    const timer = window.setTimeout(() => setHeld(null), 4000);
    return () => window.clearTimeout(timer);
  }, [held]);

  const hold = useCallback((value: T) => setHeld({ value }), []);
  const release = useCallback(() => setHeld(null), []);
  return [held ? held.value : actual, hold, release];
}
