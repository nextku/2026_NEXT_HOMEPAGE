import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image, { type StaticImageData } from "next/image";
import styled, { keyframes } from "styled-components";
import { useScrollLock } from "lib/useScrollLock";

/**
 * 사진을 화면 가득 넘겨 보는 뷰어.
 *
 * 열려 있을 때만 그린다(부모가 조건부로 마운트). 그래서 '열림' 상태를 따로
 * 받지 않고, 마운트가 곧 열림이다.
 *
 * 넘기는 동작은 가로 스크롤에 맡긴다. 손가락으로 미는 것, 트랙패드로 미는 것,
 * 화살표 버튼, 방향키가 전부 같은 스크롤 위치를 움직이므로 서로 어긋날 일이
 * 없다. 지금 몇 번째인지는 그 스크롤 위치에서 읽는다.
 */

export type ViewerPhoto = { src: StaticImageData; alt: string };

type Props = {
  title: string;
  meta?: string;
  photos: ViewerPhoto[];
  /** 처음에 보여줄 사진 */
  start?: number;
  link?: { href: string; label: string };
  onClose: () => void;
};

const fade = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;
const settle = keyframes`
  from { opacity: 0; transform: scale(0.985); }
  to { opacity: 1; transform: scale(1); }
`;

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  /* 헤더(z-index 10000)보다 위 */
  z-index: 20000;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  /* 뒤 페이지가 비치면 사진보다 글자가 먼저 읽힌다. 완전히 가린다. */
  background: #0c0b0a;
  color: #fff;
  animation: ${fade} 0.22s ease both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Bar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.6rem;
  padding: max(1.2rem, env(safe-area-inset-top)) clamp(1.6rem, 4vw, 3.2rem)
    1.2rem;
  font-size: 1.4rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(255, 255, 255, 0.62);
  font-variant-numeric: tabular-nums;
`;

const IconButton = styled.button`
  appearance: none;
  display: grid;
  place-items: center;
  width: 4.4rem;
  height: 4.4rem;
  border: 0;
  border-radius: 50%;
  background: none;
  color: #fff;
  cursor: pointer;
  transition: background 0.18s ease;

  & svg {
    width: 2.2rem;
    height: 2.2rem;
  }
  &:disabled {
    opacity: 0.28;
    cursor: default;
  }
  @media (any-hover: hover) {
    &:not(:disabled):hover {
      background: rgba(255, 255, 255, 0.1);
    }
  }
  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 2px;
  }
`;

const Stage = styled.div`
  position: relative;
  min-height: 0;
`;

const Track = styled.div`
  display: flex;
  height: 100%;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  animation: ${settle} 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;

  &::-webkit-scrollbar {
    display: none;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Slide = styled.div`
  position: relative;
  flex: 0 0 100%;
  scroll-snap-align: center;
  scroll-snap-stop: always;

  /* 사진 바깥의 빈 곳. 여기를 누르면 닫힌다. */
  & > div {
    position: absolute;
    inset: 0 clamp(0rem, 7vw, 9.6rem);
  }
  & img {
    object-fit: contain;
  }
`;

/** 좌우 화살표. 손가락으로 넘기는 좁은 화면에서는 사진을 가리므로 숨긴다. */
const Arrow = styled(IconButton)<{ $side: "left" | "right" }>`
  display: none;

  @media (min-width: 48rem) {
    display: grid;
    position: absolute;
    top: 50%;
    ${({ $side }) => $side}: clamp(0.8rem, 2vw, 2.4rem);
    transform: translateY(-50%);
  }
`;

const Caption = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1.2rem 2.4rem;
  padding: 1.6rem clamp(2rem, 4vw, 3.2rem)
    max(2rem, env(safe-area-inset-bottom));

  & strong {
    display: block;
    font-size: clamp(1.7rem, 2vw, 2rem);
    font-weight: 750;
    letter-spacing: -0.035em;
    line-height: 1.35;
    word-break: keep-all;
  }
  & span {
    display: block;
    margin-top: 0.4rem;
    font-size: 1.4rem;
    letter-spacing: 0.01em;
    color: rgba(255, 255, 255, 0.62);
    font-variant-numeric: tabular-nums;
  }
  & a {
    display: inline-flex;
    align-items: center;
    min-height: 4.4rem;
    font-size: 1.4rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: #fff;
    box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.32);
  }
  @media (any-hover: hover) {
    & a:hover {
      box-shadow: inset 0 -1px 0 #f7941e;
    }
  }
`;

export default function PhotoViewer({
  title,
  meta,
  photos,
  start = 0,
  link,
  onClose,
}: Props) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [index, setIndex] = useState(start);

  useScrollLock(true);

  const go = (to: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(0, Math.min(photos.length - 1, to));
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  // 열릴 때: 누른 사진에서 시작하고, 닫기 버튼에 초점을 준다.
  // 닫힐 때: 열기 전에 있던 자리로 초점을 돌려준다.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const track = trackRef.current;
    if (track) track.scrollLeft = start * track.clientWidth;
    closeRef.current?.focus();
    return () => opener?.focus?.();
    // 처음 한 번만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === "ArrowRight") go(index + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, onClose]);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    setIndex(Math.round(track.scrollLeft / track.clientWidth));
  };

  return createPortal(
    <Backdrop role="dialog" aria-modal="true" aria-label={`${title} 사진`}>
      <Bar>
        <span aria-live="polite">
          {index + 1} / {photos.length}
        </span>
        <IconButton
          ref={closeRef}
          type="button"
          aria-label="닫기"
          onClick={onClose}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </IconButton>
      </Bar>

      <Stage>
        <Track ref={trackRef} onScroll={onScroll}>
          {photos.map((photo, i) => (
            <Slide
              key={photo.alt + i}
              onClick={(event) => {
                if ((event.target as HTMLElement).tagName !== "IMG") onClose();
              }}
            >
              <div>
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  placeholder="blur"
                  sizes="100vw"
                  priority={i === start}
                />
              </div>
            </Slide>
          ))}
        </Track>

        {photos.length > 1 && (
          <>
            <Arrow
              $side="left"
              type="button"
              aria-label="이전 사진"
              disabled={index === 0}
              onClick={() => go(index - 1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </Arrow>
            <Arrow
              $side="right"
              type="button"
              aria-label="다음 사진"
              disabled={index === photos.length - 1}
              onClick={() => go(index + 1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </Arrow>
          </>
        )}
      </Stage>

      <Caption>
        <div>
          <strong>{title}</strong>
          {meta && <span>{meta}</span>}
        </div>
        {link && (
          <a href={link.href} target="_blank" rel="noopener noreferrer">
            {link.label}
          </a>
        )}
      </Caption>
    </Backdrop>,
    document.body,
  );
}
