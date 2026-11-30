import { useEffect, useRef, useState } from "react";

/**
 * 요소가 화면에 들어오면 한 번만 true 가 된다.
 *
 * framer-motion 의 useInView 는 v9 부터라 이 저장소(8.5.4)에서는 쓸 수 없어
 * IntersectionObserver 로 직접 한다. Why NEXT 와 Archive 가 함께 쓴다.
 */
export function useRevealed<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // 관찰이 불가능한 환경에서는 그냥 보여준다. 모션은 강조일 뿐 존재 조건이 아니다.
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          setShown(true);
          io.unobserve(entry.target);
        });
      },
      // 화면 아래에서 조금 일찍 시작해야 스크롤을 따라잡는 느낌이 난다.
      { rootMargin: "0px 0px -14% 0px", threshold: 0.05 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return { ref, shown };
}
