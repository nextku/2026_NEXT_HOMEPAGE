import { useRouter } from "next/router";
import { useEffect, useState } from "react";

/**
 * 지금 넘어가는 중인 주소.
 *
 * 탭을 누르면 다음 화면의 코드와 자료를 받는 동안 주소가 바뀌지 않는다. 그 사이에
 * 아무 일도 안 일어나면 눌린 줄 모르고 한 번 더 누른다. 누른 순간부터 "가는 중" 인
 * 주소를 알려 주면, 탭은 바로 그쪽으로 불이 들어오고 본문은 물러날 수 있다.
 *
 * 다 넘어가면(또는 실패하면) null 로 돌아간다.
 */
export function usePendingPath() {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    const start = (url: string) => setPending(url.split("?")[0].split("#")[0]);
    const done = () => setPending(null);
    router.events.on("routeChangeStart", start);
    router.events.on("routeChangeComplete", done);
    router.events.on("routeChangeError", done);
    return () => {
      router.events.off("routeChangeStart", start);
      router.events.off("routeChangeComplete", done);
      router.events.off("routeChangeError", done);
    };
  }, [router.events]);

  return pending;
}
