/**
 * 페이지 안 링크를 눌렀을 때의 이동. 점프하지 않고, 속도를 올렸다가 줄이며 그 자리에 선다.
 *
 * 사용자의 스크롤은 건드리지 않는다(DESIGN.md 6). 움직이는 것은 사용자가 누른 이동뿐이고,
 * 이동 중에 휠, 터치, 키를 쓰면 그 자리에서 손을 뗀다. 움직임을 줄인 환경에서는 바로 간다.
 */

let cancel: (() => void) | null = null;

/** 속도를 올렸다가 줄인다. 튕기지 않는다. */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const STOP_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Escape"]);

export function glideTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return false;

  const root = document.documentElement;
  const navH = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const max = root.scrollHeight - window.innerHeight;
  const top = id === "top" ? 0 : target.getBoundingClientRect().top + window.scrollY - navH;
  const to = Math.max(0, Math.min(Math.round(top), max));
  const from = window.scrollY;

  cancel?.();

  const arrive = () => {
    // 키보드로 온 사람이 이어서 읽을 수 있게 초점을 옮긴다. 윤곽선은 globals.css 에서 끈다.
    if (id !== "top") {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  };

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || Math.abs(to - from) < 2) {
    window.scrollTo(0, to);
    arrive();
    return true;
  }

  const ms = Math.min(1200, 440 + Math.abs(to - from) * 0.16);
  const t0 = performance.now();
  let raf = 0;

  const off = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("wheel", off);
    window.removeEventListener("touchstart", off);
    window.removeEventListener("keydown", onKey);
    cancel = null;
  };
  const onKey = (e: KeyboardEvent) => {
    if (STOP_KEYS.has(e.key)) off();
  };
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    window.scrollTo(0, from + (to - from) * ease(t));
    if (t < 1) {
      raf = requestAnimationFrame(step);
    } else {
      off();
      arrive();
    }
  };

  window.addEventListener("wheel", off, { passive: true });
  window.addEventListener("touchstart", off, { passive: true });
  window.addEventListener("keydown", onKey);
  cancel = off;
  raf = requestAnimationFrame(step);
  return true;
}
