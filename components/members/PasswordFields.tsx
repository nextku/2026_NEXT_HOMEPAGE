import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Circle } from "@phosphor-icons/react/dist/csr/Circle";
import React, { useState } from "react";

import { MIN_PASSWORD, checkPassword } from "lib/password";
import * as S from "styles/members/controls";
import * as U from "styles/members/ui";

/**
 * 새 비밀번호를 받는 두 칸과 규칙 표시.
 *
 * 가입, 재설정, 내 정보가 같은 것을 물어보므로 한곳에 둔다. 규칙이 갈리면
 * 한쪽에서 통과한 비밀번호가 다른 쪽에서 거절되는 일이 생긴다.
 * 타이핑할 때마다 다시 계산한다 - 제출한 뒤에 알려주면 늦다.
 */

type Props = {
  email?: string;
  password: string;
  onPassword: (v: string) => void;
  again: string;
  onAgain: (v: string) => void;
  /** 규칙과 일치 여부를 모두 만족하는지. 바깥의 제출 버튼이 이걸 본다. */
  onValidChange?: (valid: boolean) => void;
  /** 칸의 이름. 가입할 때는 처음 정하는 것이라 "비밀번호" 다. */
  label?: string;
};

export default function PasswordFields({
  email,
  password,
  onPassword,
  again,
  onAgain,
  onValidChange,
  label = "새 비밀번호",
}: Props) {
  const [reveal, setReveal] = useState(false);

  const { rules, allOk } = checkPassword(password, email);
  // 두 번째 칸은 뭔가 치기 시작한 뒤에만 판단한다. 비어 있는 동안 틀렸다고
  // 말하면 아직 하지도 않은 일을 나무라는 셈이다.
  const matched = again.length > 0 && password === again;
  const mismatch = again.length > 0 && password !== again;

  const valid = allOk && matched;
  React.useEffect(() => {
    onValidChange?.(valid);
  }, [valid, onValidChange]);

  return (
    <>
      <U.FieldBox>
        <S.FieldHead>
          <span>{label}</span>
          <button type="button" onClick={() => setReveal((v) => !v)}>
            {reveal ? "숨기기" : "보기"}
          </button>
        </S.FieldHead>
        <U.Input
          aria-label={label}
          type={reveal ? "text" : "password"}
          value={password}
          onChange={(e) => onPassword(e.target.value)}
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
        />
        <S.Rules aria-live="polite">
          {rules.map((r) => (
            <S.Rule key={r.id} $ok={r.ok}>
              {r.ok ? <Check size={15} weight="bold" /> : <Circle size={15} />}
              {r.label}
            </S.Rule>
          ))}
        </S.Rules>
      </U.FieldBox>

      <U.Field>
        <span>{label} 확인</span>
        <U.Input
          type={reveal ? "text" : "password"}
          value={again}
          onChange={(e) => onAgain(e.target.value)}
          autoComplete="new-password"
          required
        />
        {mismatch && <U.Notice $bad>두 번 입력한 비밀번호가 다릅니다.</U.Notice>}
        {matched && (
          <S.Rule as="p" $ok>
            <Check size={15} weight="bold" />
            일치합니다
          </S.Rule>
        )}
      </U.Field>
    </>
  );
}
