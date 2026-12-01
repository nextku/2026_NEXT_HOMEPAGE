import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";

import { EASE, EASE_SHEET, NARROW, WIDE, float, squircle } from "styles/demoday/base";

/**
 * 고르는 메뉴.
 *
 * 브라우저의 select 를 쓰지 않는다. 운영체제가 그리는 목록은 서체도 모서리도
 * 우리 것이 아니라서, 화면에서 그 자리만 다른 프로그램처럼 보인다.
 *
 * 넓은 화면에서는 누른 자리에서 목록이 나오고, 좁은 화면에서는 아래에서 시트가
 * 올라온다(DESIGN.md 11). 글쇠로 열었을 때는 움직이지 않는다 - 손이 글쇠에
 * 있는 사람은 결과를 바로 원한다.
 */

export type Option<T extends string> = { value: T; label: string; hint?: string };

type Props<T extends string> = {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  label: string;
  /** 어두운 면 위에 놓일 때. */
  onInk?: boolean;
};

export default function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  onInk = false,
}: Props<T>) {
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  /** 마우스나 손가락으로 열었을 때만 움직인다. */
  const [animate, setAnimate] = useState(false);

  const current = options.find((o) => o.value === value) ?? options[0];

  const show = useCallback(
    (byPointer: boolean) => {
      setActive(Math.max(0, options.findIndex((o) => o.value === value)));
      setAnimate(byPointer);
      setOpen(true);
    },
    [options, value],
  );

  const pick = useCallback(
    (v: T) => {
      setOpen(false);
      trigger.current?.focus();
      if (v !== value) onChange(v);
    },
    [onChange, value],
  );

  // 아래에 자리가 모자라면 위로 연다. 그리기 전에 정해야 한 번 깜빡이지 않는다.
  useLayoutEffect(() => {
    if (!open || !wrap.current) return;
    const rect = wrap.current.getBoundingClientRect();
    const need = Math.min(options.length * 46 + 16, 320);
    setUp(window.innerHeight - rect.bottom < need + 16 && rect.top > need);
    list.current?.focus();
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i + options.length - 1) % options.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(options[active].value);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <Wrap ref={wrap}>
      <Trigger
        ref={trigger}
        type="button"
        $onInk={onInk}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? ""}`}
        onClick={(e) => (open ? setOpen(false) : show(e.detail > 0))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show(false);
          }
        }}
      >
        <span>
          {current?.label}
          {current?.hint && <small>{current.hint}</small>}
        </span>
        <CaretDown size={13} weight="bold" aria-hidden />
      </Trigger>

      {open && (
        <>
          <Scrim onClick={() => setOpen(false)} $animate={animate} aria-hidden />
          <List
            ref={list}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={`${id}-${active}`}
            $up={up}
            $animate={animate}
            onKeyDown={onListKey}
          >
            <SheetTitle aria-hidden>{label}</SheetTitle>
            {options.map((o, i) => (
              <Item
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                $active={i === active}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(o.value)}
              >
                <span>
                  {o.label}
                  {o.hint && <small>{o.hint}</small>}
                </span>
                {o.value === value && <Check size={16} weight="bold" aria-hidden />}
              </Item>
            ))}
          </List>
        </>
      )}
    </Wrap>
  );
}

const Wrap = styled.div`
  position: relative;
  display: inline-flex;
`;

const Trigger = styled.button<{ $onInk: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 12px 0 14px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  background: ${(p) => (p.$onInk ? "rgba(128,128,128,.3)" : "var(--sunken)")};
  transition: transform 120ms ${EASE};

  /*
     좁은 화면에서는 손가락으로 누르는 크기로 키운다. 잉크 면 위의 것(개발용
     미리보기 막대)은 자리가 좁아 그대로 둔다.
  */
  ${NARROW} {
    height: ${(p) => (p.$onInk ? 34 : 44)}px;
    font-size: ${(p) => (p.$onInk ? 13.5 : 14.5)}px;
  }

  small {
    margin-left: 6px;
    font-size: inherit;
    font-weight: 450;
    opacity: 0.66;
  }
  svg {
    opacity: 0.7;
  }
  &:active {
    transform: scale(0.97);
  }
  &:focus-visible {
    outline-color: currentColor;
  }
`;

const pop = keyframes`
  from { opacity: 0; transform: scale(0.96); }
  to   { opacity: 1; transform: scale(1); }
`;

const rise = keyframes`
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
`;

const fade = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const Scrim = styled.div<{ $animate: boolean }>`
  display: none;

  ${NARROW} {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 90;
    background: rgba(0, 0, 0, 0.38);
    animation: ${(p) => (p.$animate ? fade : "none")} 240ms ${EASE} both;
  }
`;

const List = styled.ul<{ $up: boolean; $animate: boolean }>`
  z-index: 91;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: var(--sheet);
  color: var(--ink);
  outline: none;
  ${float}

  ${WIDE} {
    position: absolute;
    left: 0;
    min-width: max(100%, 220px);
    max-height: 320px;
    overflow-y: auto;
    ${squircle(18)}
    ${(p) =>
      p.$up
        ? css`
            bottom: calc(100% + 8px);
            transform-origin: bottom left;
          `
        : css`
            top: calc(100% + 8px);
            transform-origin: top left;
          `}
    animation: ${(p) => (p.$animate ? pop : "none")} 180ms ${EASE} both;
  }

  ${NARROW} {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 10px 10px calc(14px + env(safe-area-inset-bottom));
    border-radius: 26px 26px 0 0;
    /* 고를 것이 많으면(시각 목록) 시트가 화면을 넘는다. 화면의 7할에서 멈추고 안에서 넘긴다. */
    max-height: 70dvh;
    overflow-y: auto;
    overscroll-behavior: contain;
    animation: ${(p) => (p.$animate ? rise : "none")} 420ms ${EASE_SHEET} both;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* 시트로 뜰 때만 보이는 제목. 무엇을 고르는 중인지 화면이 가려져도 알 수 있다. */
const SheetTitle = styled.li`
  display: none;

  ${NARROW} {
    display: block;
    padding: 10px 14px 8px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-3);
  }
`;

const Item = styled.li<{ $active: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 42px;
  padding: 0 12px 0 14px;
  font-size: 14.5px;
  font-weight: 550;
  white-space: nowrap;
  cursor: pointer;
  background: ${(p) => (p.$active ? "var(--sunken)" : "transparent")};
  ${squircle(12)}

  small {
    margin-left: 8px;
    font-size: 13.5px;
    font-weight: 450;
    color: var(--ink-3);
  }

  ${NARROW} {
    min-height: 52px;
    font-size: 16px;
  }
`;
