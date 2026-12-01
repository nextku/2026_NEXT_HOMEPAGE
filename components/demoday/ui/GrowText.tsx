import React from "react";
import styled from "styled-components";

import { EASE, squircle } from "styles/demoday/base";

/**
 * 쓰는 만큼 늘어나는 글상자.
 *
 * 높이를 재서 맞추지 않는다. 같은 글을 보이지 않게 한 번 더 깔아 두면(::after)
 * 그 높이만큼 칸이 자라고, 글상자는 그 칸을 채운다. 스크립트로 재는 방식은 처음
 * 그릴 때와 글씨가 늦게 뜰 때 한 번씩 어긋난다.
 */
type Props = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
  /** 넣을 수 있는 글자 수. DB 의 한도보다 작게 준다. */
  maxLength?: number;
};

export default function GrowText({
  value,
  onChange,
  label,
  placeholder,
  disabled,
  rows = 3,
  maxLength,
}: Props) {
  return (
    <Grow data-value={value}>
      <textarea
        aria-label={label}
        value={value}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </Grow>
  );
}

const Grow = styled.div`
  display: grid;

  &::after,
  textarea {
    grid-area: 1 / 1 / 2 / 2;
    min-width: 0;
    padding: 12px 14px;
    font: inherit;
    font-size: 15px;
    line-height: 1.65;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    word-break: keep-all;
  }

  /* 마지막 줄바꿈 뒤에도 한 줄이 서도록 빈칸을 하나 붙인다. */
  &::after {
    content: attr(data-value) " ";
    visibility: hidden;
    border: 1px solid transparent;
  }

  textarea {
    resize: none;
    overflow: hidden;
    color: var(--ink);
    background: transparent;
    border: 1px solid var(--line-strong);
    transition: border-color 120ms ${EASE};
    ${squircle(12)}
  }
  textarea::placeholder {
    color: var(--ink-3);
  }
  /*
     && 로 특이도를 올린다. 작업 공간의 공통 초점 규칙(.dd :where(...):focus-visible)
     이 한 겹만 쓴 규칙을 이겨서, 테두리 강조와 바깥 고리가 겹쳐 두 겹으로 보였다.
     글상자는 테두리가 굵어지는 것으로 초점을 알린다.
  */
  && textarea:focus,
  && textarea:focus-visible {
    outline: none;
    border-color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--ink);
  }
  textarea:disabled {
    color: var(--ink-2);
    border-color: var(--line);
  }
`;
