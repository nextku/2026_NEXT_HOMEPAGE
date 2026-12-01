import React, { useId, useState } from "react";

import * as S from "styles/members/controls";
import * as U from "styles/members/ui";

/**
 * 적으면서 고르는 칸.
 *
 * 학과처럼 대부분은 정해진 이름 가운데 하나지만 목록에 없는 것도 적을 수 있어야
 * 하는 값에 쓴다. 브라우저의 datalist 는 운영체제가 그려서 쓰지 않는다.
 *
 * 목록은 무엇이든 적기 시작해야 나온다. 빈 칸에 수십 개를 펼치면 고르는 것이
 * 아니라 찾는 일이 된다.
 */
type Props = {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  label: string;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
};

export default function Suggest({
  value,
  onChange,
  options,
  label,
  placeholder,
  maxLength,
  required,
}: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const q = value.trim();
  // 적은 글자로 시작하는 것을 먼저, 가운데에 든 것을 그다음에 둔다.
  const hits = q ? options.filter((o) => o.includes(q) && o !== q) : [];
  const list = [...hits.filter((o) => o.startsWith(q)), ...hits.filter((o) => !o.startsWith(q))].slice(0, 6);
  const shown = open && list.length > 0;

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setActive(-1);
  };

  return (
    <S.SuggestWrap>
      <U.Input
        role="combobox"
        aria-label={label}
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        // 목록을 누르는 것이 먼저 닿도록 조금 늦게 닫는다.
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!shown) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % list.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i <= 0 ? list.length - 1 : i - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            pick(list[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {shown && (
        <S.SuggestList id={`${id}-list`} role="listbox">
          {list.map((o, i) => (
            <S.SuggestItem
              key={o}
              role="option"
              aria-selected={i === active}
              $on={i === active}
              onMouseEnter={() => setActive(i)}
              // blur 보다 먼저 일어나야 한다. click 은 칸이 닫힌 뒤에 온다.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(o);
              }}
            >
              {o}
            </S.SuggestItem>
          ))}
        </S.SuggestList>
      )}
    </S.SuggestWrap>
  );
}
