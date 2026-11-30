import { useEffect, useState } from "react";

/**
 * 지금 읽고 있는 항목의 id.
 *
 * 화면 위에서 38% 지점에 선을 긋고, 그 선을 지나간 마지막 항목을 고른다.
 * IntersectionObserver 로 하면 긴 항목과 짧은 항목이 섞였을 때 둘이 동시에
 * 잡히거나 아무것도 안 잡히는 구간이 생긴다. 항목이 몇 개뿐이라 직접 잰다.
 *
 * Archive 탭의 목차가 쓰던 방식을 그대로 옮긴 것이다. ids 는 화면에 있는
 * 요소의 id 이고, 매번 같은 배열을 넘겨야 한다(모듈 밖에 두면 된다).
 */
export function useActiveAnchor(ids: string[]) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerHeight * 0.38;
      let current = ids[0];
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      });
      // 맨 아래까지 내려오면 마지막 항목은 선에 닿지 못한다. 그때는 마지막으로 본다.
      const end =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (end && window.scrollY > 0) current = ids[ids.length - 1];
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ids]);

  return active;
}
