"use client";

import { asset } from "@/lib/asset";
import { useEffect, useRef, useState } from "react";

type Photo = { src: string; alt: string; caption: string };

/**
 * 지난 데모데이 사진 줄. 가로로 스크롤되는 줄이다.
 *
 * 페이지를 스크롤하면 그만큼 저절로 옆으로 밀리고, 손으로도 넘길 수 있다(쓸기, 마우스로 끌기,
 * 가로 휠, 화살표). 저절로 밀 때는 정해진 자리로 보내지 않고 지금 자리에서 스크롤한 만큼만 더 민다.
 * 그래야 손으로 넘겨 둔 자리가 페이지를 스크롤하는 순간 되돌아가지 않는다.
 * 손이 닿아 있는 동안과 그 직후에는 밀지 않는다. 줄어든 움직임 설정이면 저절로 밀리지 않는다.
 */
export function PhotoDrift({ photos }: { photos: readonly Photo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  /** 이 시각(performance.now)까지는 저절로 밀지 않는다. 손이 닿으면 뒤로 미룬다. */
  const hold = useRef(0);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const span = () => Math.max(0, el.scrollWidth - el.clientWidth);
    const rest = (ms: number) => {
      hold.current = performance.now() + ms;
    };

    // 이 줄이 화면을 지나간 정도(0~1).
    const progress = () => {
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      return Math.min(1, Math.max(0, (vh - box.top) / (vh + box.height)));
    };

    // 페이지 스크롤을 읽어, 지난번보다 지나간 만큼만 줄을 더 민다.
    // 브라우저가 scrollLeft 를 정수로 깎기도 해서 자리는 따로 소수로 들고 있는다.
    let raf = 0;
    let visible = false;
    let before = progress();
    let pos = reduce ? 0 : span() * before;
    let set = pos;
    if (!reduce) {
      el.scrollLeft = pos;
      set = el.scrollLeft;
    }
    const drift = () => {
      raf = 0;
      const now = progress();
      const moved = now - before;
      before = now;
      // 손이 옮겨 놓았으면 그 자리에서 이어 간다.
      if (Math.abs(el.scrollLeft - set) > 1) pos = el.scrollLeft;
      if (performance.now() < hold.current) return;
      pos = Math.min(span(), Math.max(0, pos + span() * moved));
      el.scrollLeft = pos;
      set = el.scrollLeft;
    };
    const onPageScroll = () => {
      if (!reduce && visible && !raf) raf = requestAnimationFrame(drift);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onPageScroll();
    });
    io.observe(el);

    // 화살표가 끝에서 흐려지도록 줄의 위치를 읽는다.
    let edgeRaf = 0;
    const readEdge = () => {
      edgeRaf = 0;
      const start = el.scrollLeft <= 2;
      const end = el.scrollLeft >= span() - 2;
      setEdge((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    const onRowScroll = () => {
      if (!edgeRaf) edgeRaf = requestAnimationFrame(readEdge);
    };

    // 손이 닿아 있는 동안에는 밀지 않는다. 세로로 페이지를 넘기는 손짓은 세지 않는다.
    let touch: { x: number; y: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touch) return;
      const dx = Math.abs(e.touches[0].clientX - touch.x);
      const dy = Math.abs(e.touches[0].clientY - touch.y);
      if (dx > 6 && dx > dy) rest(600);
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) rest(400);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") rest(400);
    };

    // 마우스로 끌어 넘긴다. 터치는 브라우저가 알아서 넘긴다.
    let drag: { x: number; left: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: el.scrollLeft, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) {
        drag.moved = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "";
      }
      if (drag.moved) {
        rest(400);
        el.scrollLeft = drag.left - dx;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (drag?.moved) {
        el.releasePointerCapture(e.pointerId);
        delete el.dataset.dragging;
      }
      drag = null;
    };

    window.addEventListener("scroll", onPageScroll, { passive: true });
    window.addEventListener("resize", onPageScroll);
    window.addEventListener("resize", onRowScroll);
    el.addEventListener("scroll", onRowScroll, { passive: true });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("keydown", onKey);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    readEdge();
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(edgeRaf);
      io.disconnect();
      window.removeEventListener("scroll", onPageScroll);
      window.removeEventListener("resize", onPageScroll);
      window.removeEventListener("resize", onRowScroll);
      el.removeEventListener("scroll", onRowScroll);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, []);

  /** 화살표. 사진 한 장만큼 넘긴다. */
  const step = (dir: -1 | 1) => {
    const el = ref.current;
    const item = el?.querySelector("li");
    if (!el || !item) return;
    // 부드럽게 넘어가는 동안에는 밀지 않는다.
    hold.current = performance.now() + 700;
    const gap = parseFloat(getComputedStyle(item.parentElement!).columnGap) || 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * (item.offsetWidth + gap), behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div>
      <div
        ref={ref}
        role="region"
        aria-label="지난 데모데이 사진. 옆으로 넘겨 봅니다."
        tabIndex={0}
        className="cursor-grab overflow-x-auto overscroll-x-contain [scrollbar-width:none] select-none data-dragging:cursor-grabbing [&::-webkit-scrollbar]:hidden"
      >
        <ul className="flex w-max gap-3 px-(--gutter) md:gap-5">
          {photos.map((photo, i) => (
            <li key={photo.src} className={i % 2 ? "mt-8 md:mt-14" : ""}>
              <figure className="squircle relative w-[74vw] max-w-[560px] overflow-hidden bg-surface [--r:22px] sm:w-[46vw] lg:w-[36vw]">
                {/* eslint-disable-next-line @next/next/no-img-element -- 미리 줄여 둔 webp 다섯 장 */}
                <img
                  src={asset(photo.src)}
                  alt={photo.alt}
                  loading="lazy"
                  draggable={false}
                  className="aspect-[3/2] w-full object-cover"
                />
                <figcaption className="absolute bottom-0 left-0 bg-bg px-3 py-1.5 text-[13px] font-semibold md:text-[14px]">
                  {photo.caption}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>

      {/* 마우스로는 끌 수 있다는 것이 눈에 보이지 않는다. 마우스를 쓰는 화면에만 화살표를 둔다. */}
      <div className="mt-5 hidden px-(--gutter) pointer-fine:block">
        <div className="mx-auto flex w-full max-w-[1200px] gap-2">
          <ArrowButton label="이전 사진" mark="photo_prev" disabled={edge.start} onClick={() => step(-1)}>
            ←
          </ArrowButton>
          <ArrowButton label="다음 사진" mark="photo_next" disabled={edge.end} onClick={() => step(1)}>
            →
          </ArrowButton>
        </div>
      </div>
    </div>
  );
}

function ArrowButton({
  label,
  mark,
  disabled,
  onClick,
  children,
}: {
  label: string;
  /** 방문 기록에 남는 이름(components/Analytics.tsx) */
  mark: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-track={mark}
      disabled={disabled}
      onClick={onClick}
      className="squircle grid size-11 place-items-center bg-surface text-[18px] text-fg transition-[opacity,transform] duration-[160ms] ease-(--ease) [--r:14px] hover:brightness-150 active:scale-[0.94] disabled:opacity-35 disabled:hover:brightness-100"
    >
      <span aria-hidden>{children}</span>
    </button>
  );
}
