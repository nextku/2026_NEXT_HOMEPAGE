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
 *
 * 저절로 미는 몫은 목록의 transform 으로 준다(shift). 가로 스크롤 위치(scrollLeft)를 프레임마다 쓰면
 * 휴대폰에서 뚝뚝 끊긴다: iOS 는 scrollLeft 를 정수로 깎고(3배 화면에서 한 칸이 3픽셀), 스크롤 이벤트가
 * 고르게 오지 않아(시뮬레이터에서 평균 23ms, 길게는 67ms) 그 간격만큼 한꺼번에 뛴다.
 * 그래서 목표 자리(target)를 따로 두고 프레임마다 조금씩 좇아간다.
 * 보이는 자리는 scrollLeft + shift 다. 손이 닿거나 스크롤이 멎으면 shift 를 scrollLeft 로 옮겨 적는다(settle).
 * 그래야 손으로 넘길 때 처음부터 끝까지 닿는다.
 * 목록은 폭이 고정된 칸(overflow: clip) 안에서 민다. 칸이 없으면 transform 이 줄의 스크롤 폭을 줄이는데,
 * iOS 는 transform 을 되돌린 직후에도 줄어든 폭을 그대로 써서 옮겨 적는 자리가 잘린다(727 을 적었는데 611).
 */
export function PhotoDrift({ photos }: { photos: readonly Photo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  /** 이 시각(performance.now)까지는 저절로 밀지 않는다. 손이 닿으면 뒤로 미룬다. */
  const hold = useRef(0);
  /** 밀어 둔 몫을 scrollLeft 로 옮겨 적는다. 화살표가 넘기기 전에 부른다. */
  const settleRef = useRef<() => void>(() => {});
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    const list = listRef.current;
    if (!el || !list) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // transform 은 scrollWidth 를 바꾸므로 폭은 목록의 배치 폭으로 잰다.
    let span = 0;
    const measure = () => {
      span = Math.max(0, list.offsetWidth - el.clientWidth);
    };
    measure();
    const rest = (ms: number) => {
      hold.current = performance.now() + ms;
    };

    // 이 줄이 화면을 지나간 정도(0~1). transform 만 바꾸는 동안에는 배치가 그대로라 이 읽기는 싸다.
    const progress = () => {
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      return Math.min(1, Math.max(0, (vh - box.top) / (vh + box.height)));
    };

    let left = 0; // scrollLeft. 줄의 scroll 이벤트와 settle 에서만 다시 읽는다.
    let shift = 0; // 지금 transform 으로 밀어 둔 몫(px). 왼쪽으로 민 만큼이 양수다.
    let target = 0; // shift 가 좇아가는 자리
    let before = progress();
    let raf = 0;
    let last = 0;
    let visible = false;
    let touching = false;
    let idle = 0;

    // iOS 는 끝에서 튕기는 동안 scrollLeft 를 범위 밖(음수)으로 알려 준다. 범위 안의 값만 쓴다.
    const readLeft = () => Math.min(span, Math.max(0, el.scrollLeft));
    const clamp = (v: number) => Math.min(span - left, Math.max(-left, v));
    const paint = () => {
      list.style.transform = `translate3d(${-shift}px,0,0)`;
    };
    // 화살표가 끝에서 흐려지도록 보이는 자리를 읽는다.
    const readEdge = () => {
      const at = left + shift;
      const start = at <= 2;
      const end = at >= span - 2;
      setEdge((prev) =>
        prev.start === start && prev.end === end ? prev : { start, end },
      );
    };
    const settle = () => {
      // 소수점 아래만 남았으면 이미 옮겨 적은 것이다.
      if (Math.abs(shift) < 1 && target === shift) return;
      const at = Math.min(span, Math.max(0, left + shift));
      el.scrollLeft = at;
      left = readLeft();
      // scrollLeft 는 정수로 깎인다. 깎인 만큼은 transform 에 남겨 자리가 움찔하지 않게 한다.
      shift = at - left;
      target = shift;
      paint();
    };
    settleRef.current = settle;

    if (!reduce) {
      el.scrollLeft = span * before;
      left = readLeft();
    }

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(50, now - last) : 16.7;
      last = now;
      const p = progress();
      const moved = p - before;
      before = p;
      // 손으로 넘긴 직후에는 지나간 만큼을 버린다.
      if (now >= hold.current) target = clamp(target + span * moved);
      else target = clamp(target);
      const gap = target - shift;
      if (Math.abs(gap) < 0.05) shift = target;
      else shift += gap * (1 - Math.exp(-dt / 80));
      paint();
      readEdge();
      if (shift !== target) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const kick = () => {
      if (!reduce && visible && !raf) raf = requestAnimationFrame(frame);
    };
    const onPageScroll = () => {
      kick();
      // 스크롤이 멎으면 밀어 둔 몫을 scrollLeft 로 옮겨 적는다. 닿아 있는 손이 뗀 뒤에 한다.
      window.clearTimeout(idle);
      idle = window.setTimeout(function settleWhenStill() {
        if (raf || touching) idle = window.setTimeout(settleWhenStill, 120);
        else settle();
      }, 160);
    };
    const onResize = () => {
      settle();
      measure();
      before = progress();
      readEdge();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      before = progress();
      kick();
    });
    io.observe(el);

    // 줄의 가로 스크롤은 손이 넘긴 것이다(우리는 settle 에서만 쓴다).
    const onRowScroll = () => {
      left = readLeft();
      const fixed = clamp(shift);
      if (fixed !== shift) {
        shift = fixed;
        target = clamp(target);
        paint();
      }
      readEdge();
    };

    // 손이 닿으면 밀어 둔 몫을 먼저 옮겨 적는다. 그래야 처음 사진까지 되넘길 수 있다.
    // 세로로 페이지를 넘기는 손짓은 쉬는 시간으로 세지 않는다.
    let touch: { x: number; y: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      touching = true;
      settle();
      touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touch) return;
      const dx = Math.abs(e.touches[0].clientX - touch.x);
      const dy = Math.abs(e.touches[0].clientY - touch.y);
      if (dx > 6 && dx > dy) rest(600);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0) return;
      touching = false;
      touch = null;
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        settle();
        rest(400);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        settle();
        rest(400);
      }
    };

    // 마우스로 끌어 넘긴다. 터치는 브라우저가 알아서 넘긴다.
    let drag: { x: number; left: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      settle();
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
    window.addEventListener("resize", onResize);
    el.addEventListener("scroll", onRowScroll, { passive: true });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("keydown", onKey);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    readEdge();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(idle);
      io.disconnect();
      settleRef.current = () => {};
      window.removeEventListener("scroll", onPageScroll);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("scroll", onRowScroll);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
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
    settleRef.current();
    // 부드럽게 넘어가는 동안에는 밀지 않는다.
    hold.current = performance.now() + 700;
    const gap =
      parseFloat(getComputedStyle(item.parentElement!).columnGap) || 0;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      left: dir * (item.offsetWidth + gap),
      behavior: reduce ? "auto" : "smooth",
    });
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
        {/* 밀어 둔 목록이 줄의 스크롤 폭을 바꾸지 않게 이 칸에서 잘라 둔다(아래 settle 설명). */}
        <div className="w-max overflow-clip">
          <ul
            ref={listRef}
            className="flex w-max gap-3 px-(--gutter) will-change-transform md:gap-5"
          >
            {photos.map((photo, i) => (
              <li key={photo.src} className={i % 2 ? "mt-8 md:mt-14" : ""}>
                <figure className="squircle relative w-[74vw] max-w-[560px] overflow-hidden bg-surface [--r:22px] sm:w-[46vw] lg:w-[36vw]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 미리 줄여 둔 webp 다섯 장 */}
                  <img
                    src={asset(photo.src)}
                    alt={photo.alt}
                    loading="lazy"
                    decoding="async"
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
      </div>

      {/* 마우스로는 끌 수 있다는 것이 눈에 보이지 않는다. 마우스를 쓰는 화면에만 화살표를 둔다. */}
      <div className="mt-5 hidden px-(--gutter) pointer-fine:block">
        <div className="mx-auto flex w-full max-w-[1200px] gap-2">
          <ArrowButton
            label="이전 사진"
            mark="photo_prev"
            disabled={edge.start}
            onClick={() => step(-1)}
          >
            ←
          </ArrowButton>
          <ArrowButton
            label="다음 사진"
            mark="photo_next"
            disabled={edge.end}
            onClick={() => step(1)}
          >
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
