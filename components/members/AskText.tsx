import React, { useEffect, useRef, useState } from "react";

import { useScrollLock } from "lib/useScrollLock";
import * as S from "styles/members/dialog";
import * as U from "styles/members/ui";

/**
 * 한 줄을 받는 상자.
 *
 * window.prompt 를 대신한다. components/ui/AskText 와 쓰는 법이 같고 조판만
 * 학회원 공간의 것이다. 비우고 확인하면 빈 문자열을 준다 - 링크 지우기가 그
 * 길을 쓴다.
 */

type Props = {
  open: boolean;
  title: string;
  label: string;
  placeholder?: string;
  initial?: string;
  hint?: string;
  confirmLabel?: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
};

export default function AskText({
  open,
  title,
  label,
  placeholder,
  initial = "",
  hint,
  confirmLabel = "확인",
  onSubmit,
  onCancel,
}: Props) {
  const [value, setValue] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  useScrollLock(open);

  // 열 때마다 현재 값에서 시작한다. 남아 있던 값이 보이면 헷갈린다.
  useEffect(() => {
    if (open) setValue(initial);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    inputRef.current?.select();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <S.Backdrop role="presentation" onClick={onCancel}>
      <S.Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="members-ask-title"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(value.trim());
          }}
        >
          <h2 id="members-ask-title">{title}</h2>
          {hint && <p>{hint}</p>}
          <S.FieldGap>
            <U.Field>
              <span>{label}</span>
              <U.Input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
              />
            </U.Field>
          </S.FieldGap>
          <S.Actions>
            <U.Plain type="button" onClick={onCancel}>
              취소
            </U.Plain>
            <U.Ink type="submit">{confirmLabel}</U.Ink>
          </S.Actions>
        </form>
      </S.Card>
    </S.Backdrop>
  );
}
