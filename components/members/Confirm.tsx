import React, { useEffect, useRef } from "react";

import { useScrollLock } from "lib/useScrollLock";
import * as S from "styles/members/dialog";
import * as U from "styles/members/ui";

/**
 * 확인 상자.
 *
 * window.confirm 을 쓰지 않는다. 그것은 브라우저가 그리는 것이라 서체도 색도
 * 우리 것이 아니고, 지우기처럼 되돌릴 수 없는 일을 묻는 자리가 남의 것처럼 보인다.
 *
 * components/ui/Confirm 과 쓰는 법이 같다. 학회원 공간의 조판으로 다시 그렸을
 * 뿐이다. 되돌릴 수 없는 일에는 tone="danger" 를 준다 - 확인 버튼의 글자색이
 * 달라진다.
 */

type Props = {
  open: boolean;
  title: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "normal";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function Confirm({
  open,
  title,
  detail,
  confirmLabel = "확인",
  cancelLabel = "취소",
  tone = "normal",
  busy = false,
  onConfirm,
  onCancel,
}: Props) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    // 열리면 확인에 포커스를 둔다. 엔터로 끝낼 수 있어야 한다(예전 상자와 같다).
    confirmRef.current?.focus();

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
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="members-confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="members-confirm-title">{title}</h2>
        {detail && <p>{detail}</p>}
        <S.Actions>
          <U.Plain type="button" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </U.Plain>
          {tone === "danger" ? (
            <U.Danger ref={confirmRef} type="button" onClick={onConfirm} disabled={busy}>
              {busy ? "처리 중" : confirmLabel}
            </U.Danger>
          ) : (
            <U.Ink ref={confirmRef} type="button" onClick={onConfirm} disabled={busy}>
              {busy ? "처리 중" : confirmLabel}
            </U.Ink>
          )}
        </S.Actions>
      </S.Card>
    </S.Backdrop>
  );
}
