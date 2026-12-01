import { X } from "@phosphor-icons/react/dist/csr/X";
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styled, { keyframes } from "styled-components";

import { EASE } from "styles/demoday/base";

/**
 * 사진 크게 보기.
 *
 * 트래커에 넣는 사진은 대개 대시보드나 설문 결과의 화면 갈무리다. 글 폭(680px)에
 * 맞춰 줄어든 채로는 숫자가 읽히지 않는다. 누르면 화면 가득 보여준다.
 *
 * 화면 맨 위 층에 그린다(작업 공간 뿌리에 붙인다). 버전 기록처럼 이미 화면을
 * 덮고 있는 층 안에서 열어도 그 위에 떠야 하고, 그 층이 움직임(transform)을
 * 갖고 있으면 안쪽의 fixed 가 화면이 아니라 그 층을 기준으로 잡히기 때문이다.
 */
type Props = {
  src: string;
  alt?: string;
  onClose: () => void;
};

export default function Lightbox({ src, alt, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // 닫으면 열기 전에 있던 자리로 돌아간다. 자판으로 연 사람이 길을 잃지 않게.
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    /*
       Esc 는 이 층만 닫는다. 버전 기록도 Esc 를 듣고 있어서, 먼저 받아 멈추지
       않으면 사진을 닫으려다 버전 기록까지 닫힌다. 그래서 내려가는 길(capture)에서
       잡는다. Tab 은 닫기 단추 하나에 묶어 둔다 - 뒤의 화면으로 넘어가지 않게.
    */
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);

    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;
  const root = document.querySelector(".dd") ?? document.body;

  return createPortal(
    <Layer role="dialog" aria-modal="true" aria-label={alt ? `사진: ${alt}` : "사진"} onClick={onClose}>
      <Close
        ref={closeRef}
        type="button"
        aria-label="닫기"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <X size={20} weight="bold" />
      </Close>
      {/* 사진을 누른 것은 닫으려는 것이 아니다. 바깥을 눌렀을 때만 닫는다. */}
      <img src={src} alt={alt ?? ""} onClick={(e) => e.stopPropagation()} />
    </Layer>,
    root,
  );
}

const show = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const grow = keyframes`
  from { opacity: 0; transform: scale(0.97); }
  to   { opacity: 1; transform: scale(1); }
`;

const Layer = styled.div`
  position: fixed;
  inset: 0;
  z-index: 120;
  display: grid;
  place-items: center;
  padding: 56px 16px calc(24px + env(safe-area-inset-bottom));
  /* 사진 뒤는 어느 모드에서나 어둡다. 밝은 바탕에서는 사진의 흰 여백이 묻힌다. */
  background: rgba(10, 10, 10, 0.9);
  cursor: zoom-out;
  animation: ${show} 180ms ${EASE} both;

  img {
    display: block;
    max-width: 100%;
    max-height: calc(100dvh - 96px);
    object-fit: contain;
    border-radius: 10px;
    cursor: default;
    animation: ${grow} 180ms ${EASE} both;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    img {
      animation: none;
    }
  }
`;

const Close = styled.button`
  position: absolute;
  top: calc(10px + env(safe-area-inset-top));
  right: 12px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  color: #ededed;
  cursor: pointer;
  transition: background-color 120ms ${EASE};

  &:focus-visible {
    outline: 2px solid #ededed;
    outline-offset: 3px;
  }
  @media (hover: hover) {
    &:hover {
      background: rgba(255, 255, 255, 0.24);
    }
  }
`;
