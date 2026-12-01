import { Check as CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import React from "react";

import * as S from "styles/members/controls";

/**
 * 체크 상자.
 *
 * 브라우저의 체크 상자는 크기도 색도 운영체제마다 달라서 직접 그린다. 동작은
 * 같게 둔다: 줄 어디를 눌러도 바뀌고, 스페이스로도 바뀐다(button 이라 그렇다).
 */
export default function Check({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <S.CheckRow
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <i aria-hidden>{checked && <CheckIcon size={14} weight="bold" />}</i>
      <span>{children}</span>
    </S.CheckRow>
  );
}
