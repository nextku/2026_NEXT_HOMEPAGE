import React, { useRef } from "react";
import styled from "styled-components";

import { EASE, NARROW, squircle } from "styles/demoday/base";

/**
 * 몇 가지 가운데 하나를 고르는 칸.
 *
 * 평가 점수(없음 / 부족 / 충분 / 뛰어남)와 공개 방식처럼 선택지가 적고 모두
 * 한눈에 보여야 하는 곳에 쓴다. 펼치는 목록보다 한 번 덜 누른다.
 *
 * 브라우저의 라디오 버튼을 쓰지 않고 그리지만 동작은 같게 둔다: 탭으로는 묶음에
 * 한 번만 들어오고, 화살표로 옮기면 바로 골라진다.
 */
export type SegmentOption<T> = { value: T; label: string };

type Props<T> = {
  value: T | null;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
  /** 화면에는 안 보이고 읽어 주는 이름. */
  label: string;
  disabled?: boolean;
};

export default function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  disabled,
}: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = options.findIndex((o) => o.value === value);

  const move = (to: number) => {
    const n = (to + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };

  return (
    <Track role="radiogroup" aria-label={label} $n={options.length}>
      {options.map((o, i) => (
        <Seg
          key={String(o.value)}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          // 고른 것이 없을 때는 첫 칸으로 들어온다.
          tabIndex={o.value === value || (at < 0 && i === 0) ? 0 : -1}
          disabled={disabled}
          $on={o.value === value}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") {
              e.preventDefault();
              move(at < 0 ? 0 : at + 1);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
              e.preventDefault();
              move(at < 0 ? options.length - 1 : at - 1);
            }
          }}
        >
          {o.label}
        </Seg>
      ))}
    </Track>
  );
}

const Track = styled.div<{ $n: number }>`
  display: grid;
  grid-template-columns: repeat(${(p) => p.$n}, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  background: var(--sunken);
  ${squircle(14)}
`;

const Seg = styled.button<{ $on: boolean }>`
  height: 40px;
  padding: 0 6px;
  border-radius: 11px;
  font-size: 14px;
  font-weight: ${(p) => (p.$on ? 700 : 550)};
  white-space: nowrap;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink-2)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "transparent")};
  transition: background-color 120ms ${EASE}, transform 120ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: ${(p) => (p.$on ? 1 : 0.5)};
  }
  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${(p) => (p.$on ? "var(--ink)" : "rgba(128, 128, 128, 0.16)")};
    }
  }

  ${NARROW} {
    height: 48px;
    font-size: 14.5px;
  }

  @supports (corner-shape: squircle) {
    corner-shape: squircle;
    border-radius: 15px;
  }
`;
