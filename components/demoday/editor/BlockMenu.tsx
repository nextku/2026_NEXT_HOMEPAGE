import { ArrowDown } from "@phosphor-icons/react/dist/csr/ArrowDown";
import { ArrowUp } from "@phosphor-icons/react/dist/csr/ArrowUp";
import { CheckSquare } from "@phosphor-icons/react/dist/csr/CheckSquare";
import { CopySimple } from "@phosphor-icons/react/dist/csr/CopySimple";
import { ListBullets } from "@phosphor-icons/react/dist/csr/ListBullets";
import { ListNumbers } from "@phosphor-icons/react/dist/csr/ListNumbers";
import { Quotes } from "@phosphor-icons/react/dist/csr/Quotes";
import { TextHOne } from "@phosphor-icons/react/dist/csr/TextHOne";
import { TextHThree } from "@phosphor-icons/react/dist/csr/TextHThree";
import { TextHTwo } from "@phosphor-icons/react/dist/csr/TextHTwo";
import { TextT } from "@phosphor-icons/react/dist/csr/TextT";
import { Trash } from "@phosphor-icons/react/dist/csr/Trash";
import type { Editor } from "@tiptap/core";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

import * as S from "styles/demoday/doc";

import {
  deleteBlock,
  duplicateBlock,
  isTextBlock,
  moveBlock,
  turnBlockInto,
  type BlockKind,
} from "./blocks";

/**
 * 블록 손잡이를 눌렀을 때 열리는 메뉴.
 *
 * 끌어 옮기는 것은 마우스가 있어야 하고 멀리 옮길 때 좋다. 한두 칸 옮기거나,
 * 하나 더 만들거나, 지우거나, 문단을 제목으로 바꾸는 일은 여기서 한다.
 * 문단 손잡이와 표의 모서리 손잡이가 같은 메뉴를 쓴다.
 */

const KINDS: { kind: BlockKind; label: string; Icon: React.ElementType }[] = [
  { kind: "paragraph", label: "본문", Icon: TextT },
  { kind: "heading1", label: "제목 1", Icon: TextHOne },
  { kind: "heading2", label: "제목 2", Icon: TextHTwo },
  { kind: "heading3", label: "제목 3", Icon: TextHThree },
  { kind: "bulletList", label: "글머리 목록", Icon: ListBullets },
  { kind: "orderedList", label: "번호 목록", Icon: ListNumbers },
  { kind: "taskList", label: "체크 목록", Icon: CheckSquare },
  { kind: "blockquote", label: "인용", Icon: Quotes },
];

type Props = {
  editor: Editor;
  /** 블록이 시작하는 자리. */
  pos: number;
  /** 닫는다. 메뉴에서 무언가를 골랐을 때와 밖을 눌렀을 때 부른다. */
  onClose: () => void;
};

export default function BlockMenu({ editor, pos, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  /** 아래에 자리가 없으면 위로 연다. 화면 아래에는 제출 막대가 떠 있다. */
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 96 && r.top - r.height - 40 > 0) setUp(true);
  }, []);

  // 밖을 누르거나, Esc 를 누르거나, 글을 치기 시작하면 닫는다.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const host = ref.current?.parentElement;
      if (host && e.target instanceof Node && host.contains(e.target)) return;
      close.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
        editor.view.focus();
        return;
      }
      // 메뉴 안에서 Tab 과 Enter 로 고르는 것은 둔다. 편집기에 치는 글쇠만 본다.
      if (e.target instanceof Node && editor.view.dom.contains(e.target)) close.current();
    };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [editor]);

  const doc = editor.state.doc;
  const node = pos >= 0 && pos <= doc.content.size ? doc.nodeAt(pos) : null;
  if (!node) return null;
  const index = doc.resolve(pos).index(0);

  const kindOf = (): BlockKind | null => {
    if (node.type.name === "heading") return `heading${node.attrs.level as 1 | 2 | 3}`;
    return isTextBlock(node.type.name) ? (node.type.name as BlockKind) : null;
  };
  const now = kindOf();

  // 누르는 순간 커서가 편집기를 떠나지 않게 한다(자판이 내려가지 않는다).
  const keep = (e: React.SyntheticEvent) => e.preventDefault();
  const item = (
    label: string,
    icon: React.ReactNode,
    run: () => void,
    opts: { danger?: boolean; disabled?: boolean; on?: boolean } = {},
  ) => (
    <S.BlockMenuItem
      key={label}
      type="button"
      role="menuitem"
      $danger={opts.danger}
      $on={opts.on}
      aria-current={opts.on ? "true" : undefined}
      disabled={opts.disabled}
      onMouseDown={keep}
      onClick={() => {
        run();
        // 손잡이를 누르며 떠났던 커서를 편집기로 돌려놓는다. 옮긴 블록에서 바로 이어 쓴다.
        if (!editor.isDestroyed) editor.view.focus();
        onClose();
      }}
    >
      {icon}
      {label}
    </S.BlockMenuItem>
  );

  return (
    <S.BlockMenuAt ref={ref} $up={up}>
      <S.BlockMenuCard role="menu" aria-label="블록">
        {item("위로", <ArrowUp size={17} />, () => moveBlock(editor, pos, -1), {
          disabled: index === 0,
        })}
        {item("아래로", <ArrowDown size={17} />, () => moveBlock(editor, pos, 1), {
          disabled: index >= doc.childCount - 1,
        })}
        {item("복제", <CopySimple size={17} />, () => duplicateBlock(editor, pos))}
        {item("삭제", <Trash size={17} />, () => deleteBlock(editor, pos), { danger: true })}
        {now && (
          <>
            <p>바꾸기</p>
            {KINDS.map(({ kind, label, Icon }) =>
              item(label, <Icon size={17} />, () => turnBlockInto(editor, pos, kind), {
                on: kind === now,
              }),
            )}
          </>
        )}
      </S.BlockMenuCard>
    </S.BlockMenuAt>
  );
}
