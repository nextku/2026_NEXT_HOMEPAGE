import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import * as S from "styles/demoday/teams";

/**
 * 그 자리에서 여는 고치기 창.
 *
 * 개요에서 팀 정보를 고칠 때 쓴다. 다른 화면으로 보내지 않는다 - 이름 하나 고치러
 * 갔다가 돌아오는 길이 한 번 더 생기면 고치지 않게 된다.
 *
 * 넓은 화면에서는 가운데에 뜨고, 좁은 화면에서는 아래에서 시트가 올라온다
 * (DESIGN.md 11). 닫을 때도 나온 길로 돌아간다. 뒤가 바로 바뀌면 방금 무엇을
 * 닫았는지 놓친다.
 */
type Props = {
  /** 창의 이름. 화면 읽기가 읽는다. */
  label: string;
  onClose: () => void;
  children: (close: () => void) => React.ReactNode;
};

const OUT_MS = 220;

export default function EditSheet({ label, onClose, children }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  const [leaving, setLeaving] = useState(false);
  const closed = useRef(false);
  /** 열기 전에 초점이 있던 곳. 닫으면 거기로 돌려준다. */
  const opener = useRef<HTMLElement | null>(null);

  // 작업 공간의 뿌리(.dd)에 건다. 색 토큰이 거기 걸려 있고, 본문의 겹침 순서에서 벗어난다.
  useEffect(() => {
    /*
       초점이 있던 곳은 안의 내용이 그려지기 전에 적어 둔다. 안의 칸이 먼저 초점을
       가져간 뒤에 적으면, 닫을 때 이미 사라진 칸으로 돌려보내게 된다.
    */
    if (!opener.current) opener.current = document.activeElement as HTMLElement | null;
    setHost(document.querySelector(".dd") ?? document.body);
  }, []);

  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      onClose();
      return;
    }
    setLeaving(true);
    window.setTimeout(onClose, OUT_MS);
  }, [onClose]);

  useEffect(() => {
    if (!host) return;
    // 안의 내용이 스스로 초점을 잡지 않았을 때만 첫 칸에 둔다.
    if (!panel.current?.contains(document.activeElement)) {
      panel.current?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      // 초점이 창 밖으로 나가지 않게 한 바퀴 돌린다.
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.from(
        panel.current.querySelectorAll<HTMLElement>(
          "a[href], button:not(:disabled), input:not([hidden]):not(:disabled), textarea, [tabindex]:not([tabindex='-1'])",
        ),
      ).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const head = items[0];
      const tail = items[items.length - 1];
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    // 뒤의 화면이 함께 밀리지 않게 한다.
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      // 연 단추가 그 사이에 사라졌을 수 있다(채운 칸의 단추). 남아 있을 때만 돌려준다.
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
    };
  }, [host, close]);

  if (!host) return null;

  return createPortal(
    <S.SheetLayer data-leaving={leaving ? "" : undefined}>
      <S.SheetScrim onClick={close} aria-hidden />
      <S.SheetPanel ref={panel} role="dialog" aria-modal="true" aria-label={label}>
        <S.SheetGrip aria-hidden />
        {children(close)}
      </S.SheetPanel>
    </S.SheetLayer>,
    host,
  );
}
