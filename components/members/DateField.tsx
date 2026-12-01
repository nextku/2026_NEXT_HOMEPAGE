import React, { useEffect, useRef, useState } from "react";

import * as U from "styles/members/ui";

/**
 * 날짜를 적는 칸.
 *
 * 브라우저의 날짜 고르기는 운영체제가 그려서 화면에서 그 자리만 남의 것처럼
 * 보이고, 휴대폰에서는 화면 절반을 덮는다. 여기서 다루는 날짜는 마감이나 기수
 * 기간처럼 이미 알고 있는 하루라, 여덟 자리를 치는 편이 빠르다. 숫자만 치면
 * 줄표는 알아서 들어간다.
 *
 * 다 적지 않았거나 없는 날짜(2월 30일)는 바깥에 내보내지 않는다. 반쯤 적힌 값이
 * 저장되면 안 된다.
 */

const shape = (raw: string) => {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join("-");
};

const isDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};

type Props = {
  /** "" 이거나 "2026-03-01". */
  value: string;
  /** 칠 때마다. 온전한 날짜이거나 빈 값일 때만 그 값을, 아니면 "" 을 준다. */
  onChange?: (value: string) => void;
  /** 칸을 떠날 때. 온전한 날짜이거나 빈 값일 때만 부른다. */
  onCommit?: (value: string) => void;
  label: string;
  disabled?: boolean;
};

export default function DateField({ value, onChange, onCommit, label, disabled }: Props) {
  const [text, setText] = useState(value);
  const [left, setLeft] = useState(false);
  // 내가 내보낸 값이 되돌아온 것인지, 바깥에서 바꾼 것인지 가린다.
  const sent = useRef(value);

  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(value);
  }, [value]);

  const ok = text === "" || isDate(text);

  return (
    <>
      <U.Input
        aria-label={label}
        inputMode="numeric"
        placeholder="2026-03-01"
        autoComplete="off"
        disabled={disabled}
        value={text}
        $bad={left && !ok}
        onChange={(e) => {
          const next = shape(e.target.value);
          setText(next);
          setLeft(false);
          const out = next === "" || isDate(next) ? next : "";
          sent.current = out;
          onChange?.(out);
        }}
        onBlur={() => {
          setLeft(true);
          if (ok) onCommit?.(text);
        }}
      />
      {left && !ok && <small>2026-03-01 처럼 여덟 자리로 적어 주세요.</small>}
    </>
  );
}
