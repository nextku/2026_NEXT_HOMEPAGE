"use client";

import { flush, ping, slug, track } from "@/lib/track";
import { useEffect } from "react";

/**
 * 방문 기록을 거는 자리. 화면에는 아무것도 그리지 않는다.
 *
 * 컴포넌트마다 기록 코드를 심지 않고 여기 한 곳에서 문서 전체를 지켜본다. 구역과
 * 링크가 늘어도 아래 규칙만 지키면 따로 손대지 않아도 기록된다(DESIGN.md 9).
 *
 *   구역      <section aria-labelledby="이름-title"> 의 "이름". 내비는 nav, 푸터는 footer.
 *   신청      data-track="signup" 을 단 링크
 *   버튼      data-track="무엇" 을 단 button
 *   링크      #으로 시작하면 페이지 안 이동, 그 밖은 나가는 링크(어디로 가는지는 주소에서 읽는다)
 */

/** 이 요소가 어느 자리에 있나 */
function placeOf(el: Element) {
  if (el.closest("header")) return "nav";
  if (el.closest("footer")) return "footer";
  const label = el
    .closest("section[aria-labelledby]")
    ?.getAttribute("aria-labelledby");
  return label ? label.replace(/-title$/, "") : "page";
}

/** 나가는 링크가 어디로 가나. 주소 전체가 아니라 짧은 이름만 남긴다. */
function destination(href: string) {
  if (href.startsWith("mailto:")) return "mail";
  if (href.startsWith("tel:")) return "tel";
  try {
    const url = new URL(href, window.location.href);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "next-ku.com") return `next_${slug(url.pathname) ?? "home"}`;
    if (host.endsWith("event-us.kr")) return "eventus";
    if (host.endsWith("instagram.com")) return "instagram";
    if (host.endsWith("linkedin.com")) return "linkedin";
    if (host.startsWith("map.") || host === "naver.me") return "map";
    return host;
  } catch {
    return "unknown";
  }
}

const DEPTHS = [25, 50, 75, 100] as const;
const STAYS = [10, 30, 60, 120, 300] as const;

/** 방문은 페이지를 연 한 번만 센다(개발 화면은 효과를 두 번 돌린다). */
let counted = false;

export function Analytics() {
  useEffect(() => {
    if (!counted) {
      counted = true;
      track("page_view");
      ping();
    }

    /* ── 구역: 화면 가운데 띠를 지나갈 때 한 번. 구역이 화면보다 길어도 잡힌다. ── */
    const seen = new Set<string>();
    const see =
      (observer: IntersectionObserver, name: (el: Element) => string) =>
      (entries: IntersectionObserverEntry[]) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          const key = name(entry.target);
          if (seen.has(key)) continue;
          seen.add(key);
          track("section_view", key);
        }
      };
    const io: IntersectionObserver = new IntersectionObserver(
      (e) => see(io, placeOf)(e),
      {
        rootMargin: "-45% 0px -45% 0px",
      },
    );
    document
      .querySelectorAll("section[aria-labelledby]")
      .forEach((el) => io.observe(el));
    // 푸터는 맨 아래에 붙은 낮은 띠라 넓은 화면에서는 가운데까지 올라오지 않는다. 절반이 보이면 본 것으로 친다.
    const foot: IntersectionObserver = new IntersectionObserver(
      (e) => see(foot, () => "footer")(e),
      {
        threshold: 0.5,
      },
    );
    document.querySelectorAll("footer").forEach((el) => foot.observe(el));

    /* ── 스크롤 깊이: 페이지의 25, 50, 75, 100% 지점에 처음 닿을 때 ── */
    const reached = new Set<number>();
    let raf = 0;
    const readDepth = () => {
      raf = 0;
      const total = document.documentElement.scrollHeight;
      if (total <= 0) return;
      const pct = ((window.scrollY + window.innerHeight) / total) * 100;
      for (const mark of DEPTHS) {
        // 맨 아래는 주소창이 접히고 펴지며 몇 px 모자랄 수 있다.
        if (pct >= (mark === 100 ? 99 : mark) && !reached.has(mark)) {
          reached.add(mark);
          track("scroll_depth", undefined, `p${mark}`);
        }
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(readDepth);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    /* ── 머문 시간: 화면이 보이는 동안만 센다. 뒤에 열어 둔 탭은 세지 않는다. ── */
    let seconds = 0;
    const clock = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      seconds += 1;
      if ((STAYS as readonly number[]).includes(seconds))
        track("stay", undefined, `t${seconds}`);
      if (seconds % 60 === 0) ping();
    }, 1000);

    /* ── 클릭: 링크와 버튼 전부 ── */
    const onClick = (event: MouseEvent) => {
      const el = (event.target as Element | null)?.closest?.("a, button");
      if (!el) return;
      const place = placeOf(el);
      const mark = el.getAttribute("data-track");

      if (mark === "signup")
        return track("signup_click", place, undefined, true);
      if (el.tagName === "BUTTON")
        return track("ui_click", place, mark ?? "button");

      const href = el.getAttribute("href") ?? "";
      if (href.startsWith("#"))
        return track("nav_click", place, href.slice(1) || "top");
      // 나가는 링크는 누른 뒤 화면을 떠나므로 바로 보낸다.
      track("link_click", place, mark ?? destination(href), true);
    };
    document.addEventListener("click", onClick, true);

    /* ── 떠날 때 남은 것을 보낸다. 돌아오면 접속 신호를 다시 낸다. ── */
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush(true);
      else ping();
    };
    const onLeave = () => flush(true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);

    return () => {
      io.disconnect();
      foot.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.clearInterval(clock);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  return null;
}
