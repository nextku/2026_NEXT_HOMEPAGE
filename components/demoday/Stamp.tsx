import React from "react";
import styled, { keyframes } from "styled-components";

import { EASE } from "styles/demoday/base";

/**
 * 도장.
 *
 * 상태를 색 점이나 배지로 말하지 않고 찍는다(DESIGN.md 7). 종이에 찍은 것처럼
 * 조금 기울고, 잉크가 덜 묻은 자리가 있다. 덜 묻은 결은 노이즈 마스크로 만든다 -
 * 그림 파일을 쓰면 크기와 색을 바꿀 때마다 다시 뽑아야 한다.
 */

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><filter id='n'><feTurbulence baseFrequency='.85' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.28'/></filter><rect width='96' height='96' filter='url(%23n)'/></svg>\")";

const press = keyframes`
  from { transform: rotate(-9deg) scale(1.15); opacity: 0; }
  to   { transform: rotate(-9deg) scale(1); opacity: 0.88; }
`;

const Ring = styled.span<{ $size: number; $play: boolean }>`
  display: inline-grid;
  place-items: center;
  align-content: center;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  border: ${(p) => Math.max(1.5, p.$size / 36)}px solid var(--stamp);
  border-radius: 50%;
  color: var(--stamp);
  text-align: center;
  line-height: 1.1;
  opacity: 0.88;
  transform: rotate(-9deg);
  -webkit-mask-image: ${NOISE};
  mask-image: ${NOISE};
  pointer-events: none;
  user-select: none;
  animation: ${(p) => (p.$play ? press : "none")} 180ms ${EASE} both;

  b {
    font-family: var(--f-poster);
    font-weight: 800;
    font-size: ${(p) => p.$size * 0.25}px;
    letter-spacing: 0;
  }
  small {
    display: block;
    margin-top: 1px;
    font-family: var(--f-poster-latin);
    font-variation-settings: "wdth" 80;
    font-weight: 700;
    font-size: ${(p) => p.$size * 0.17}px;
    letter-spacing: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export default function Stamp({
  label,
  date,
  size = 74,
  play = false,
  className,
}: {
  label: "제출" | "선정" | "지각";
  /** 12. 03 */
  date?: string;
  size?: number;
  /** 찍히는 순간에만 true. 화면에 이미 있던 도장은 움직이지 않는다. */
  play?: boolean;
  className?: string;
}) {
  return (
    <Ring $size={size} $play={play} className={className} aria-label={`${label} ${date ?? ""}`.trim()}>
      <span>
        <b>{label}</b>
        {date && <small>{date}</small>}
      </span>
    </Ring>
  );
}
