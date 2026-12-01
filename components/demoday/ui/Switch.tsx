import React from "react";
import styled from "styled-components";

import { EASE, NARROW } from "styles/demoday/base";

/**
 * 켜고 끄는 스위치.
 *
 * 브라우저의 체크 상자를 쓰지 않고 그린다. 동작은 버튼 그대로라 스페이스와
 * 엔터로 바뀌고, 읽어 주는 프로그램에는 스위치로 알려진다(role="switch").
 *
 * 색으로 켜짐을 말하지 않는다. 켜지면 잉크로 차고 손잡이가 오른쪽으로 간다 -
 * 이 작업 공간에서 상태는 색이 아니라 면의 무게로 가른다(DESIGN.md 5).
 */
type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 화면에는 안 보이고 읽어 주는 이름. */
  label: string;
  disabled?: boolean;
};

export default function Switch({ checked, onChange, label, disabled }: Props) {
  return (
    <Hit
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <Track $on={checked}>
        <Knob $on={checked} />
      </Track>
    </Hit>
  );
}

/* 누르는 자리는 보이는 것보다 넓게 잡는다. 좁은 화면에서는 48px 을 채운다. */
const Hit = styled.button`
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 56px;
  height: 36px;
  border-radius: 999px;

  &:disabled {
    opacity: 0.5;
  }

  ${NARROW} {
    height: 48px;
  }
`;

const Track = styled.span<{ $on: boolean }>`
  position: relative;
  display: block;
  width: 52px;
  height: 30px;
  border-radius: 999px;
  border: 1.5px solid ${(p) => (p.$on ? "var(--ink)" : "var(--line-strong)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "transparent")};
  transition: background-color 180ms ${EASE}, border-color 180ms ${EASE};
`;

const Knob = styled.span<{ $on: boolean }>`
  position: absolute;
  top: 3px;
  left: 3px;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: ${(p) => (p.$on ? "var(--paper)" : "var(--line-strong)")};
  transform: translateX(${(p) => (p.$on ? 22 : 0)}px);
  transition: transform 180ms ${EASE}, background-color 180ms ${EASE};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
