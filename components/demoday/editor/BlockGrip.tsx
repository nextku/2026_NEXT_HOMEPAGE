import { DotsSixVertical } from "@phosphor-icons/react/dist/csr/DotsSixVertical";
import type { Editor } from "@tiptap/core";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import { NodeRangeSelection } from "@tiptap/extension-node-range";
import type { Node as PMNode } from "@tiptap/pm/model";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import * as S from "styles/demoday/doc";

import BlockMenu from "./BlockMenu";
import { blockDrag, startBlockDrag } from "./blocks";

/**
 * 블록 왼쪽의 손잡이.
 *
 * 마우스가 올라간 블록(문단, 제목, 목록, 인용, 코드, 사진, 구분선) 옆에 선다.
 * 끌면 그 블록이 옮겨지고, 누르면 메뉴가 열린다. 어느 블록 위에 있는지 찾고
 * 손잡이를 그 옆에 놓는 일은 라이브러리(@tiptap/extension-drag-handle)가 한다.
 *
 * 표는 여기서 다루지 않는다. 표 왼쪽은 줄 손잡이의 자리라서, 표를 옮기는 손잡이는
 * 표의 왼쪽 위 모서리에 따로 있다(TableControls).
 */

type Hover = { pos: number; type: string; dy: number };

/** 손잡이를 블록의 첫 줄 높이에 맞추려고 내리는 양(px). 블록마다 첫 줄의 자리가 다르다. */
function dropOf(node: PMNode): number {
  switch (node.type.name) {
    case "heading":
      return node.attrs.level === 1 ? 3 : node.attrs.level === 2 ? 1 : 0;
    case "blockquote":
      return 14;
    case "codeBlock":
      return 13;
    case "image":
      return 4;
    case "horizontalRule":
      return 3;
    default:
      return 2;
  }
}

export default function BlockGrip({ editor }: { editor: Editor }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const [open, setOpen] = useState(false);
  const hoverRef = useRef<Hover | null>(null);
  hoverRef.current = hover;
  const openRef = useRef(false);
  openRef.current = open;

  /*
     아래 둘은 한 번 만든 것을 끝까지 쓴다. 바뀌면 라이브러리가 손잡이를 처음부터
     다시 세우는데, 그때마다 끌기를 듣는 귀가 하나씩 더 붙는다.
  */
  const onNodeChange = useCallback(({ node, pos }: { node: PMNode | null; pos: number }) => {
    setHover(node && pos >= 0 ? { pos, type: node.type.name, dy: dropOf(node) } : null);
  }, []);
  const tippyOptions = useMemo(
    () => ({
      offset: [0, 0] as [number, number],
      duration: 100,
      // 기본값(9999)이면 위쪽 내비게이션과 제출 막대 위로 올라온다.
      zIndex: 20,
    }),
    [],
  );

  const meta = useCallback(
    (key: "lockDragHandle" | "hideDragHandle", value: boolean) => {
      if (!editor.isDestroyed) editor.commands.setMeta(key, value);
    },
    [editor],
  );

  // 잡고 있던 블록이 사라지면(함께 쓰는 사람이 지웠다) 메뉴도 닫고 묶어 둔 것도 푼다.
  useEffect(() => {
    if (hover || !open) return;
    setOpen(false);
    meta("lockDragHandle", false);
  }, [hover, open, meta]);

  const shut = useCallback(
    (hide: boolean) => {
      setOpen(false);
      // 메뉴가 열린 동안에는 손잡이를 그 블록에 묶어 둔다. 닫으면 푼다.
      if (hide) meta("hideDragHandle", true);
      else meta("lockDragHandle", false);
    },
    [meta],
  );

  const toggle = () => {
    if (open) {
      shut(false);
      return;
    }
    setOpen(true);
    meta("lockDragHandle", true);
  };

  useEffect(() => {
    const dom = editor.view.dom;
    const host = dom.parentElement;

    /*
       글을 치기 시작하면 손잡이를 치운다. 라이브러리도 숨기기는 하는데 "어느 블록을
       잡고 있었는지" 는 지우지 않아서, 그 블록에 다시 마우스를 올려도 손잡이가
       돌아오지 않는다. 잡은 것까지 지우라고 알린다.
    */
    const onKey = () => {
      if (hoverRef.current && !openRef.current) meta("hideDragHandle", true);
    };

    /*
       끌기 시작. 라이브러리가 먼저 듣고(마우스 높이에서 블록을 찾아 고른다), 이쪽은
       그 뒤에 듣는다. 손잡이가 붙어 있던 블록과 라이브러리가 찾은 블록이 다르거나
       못 찾았으면 손잡이가 붙어 있던 블록으로 바로잡는다.
    */
    const onDragStart = (e: DragEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(".dd-grip")) return;
      const h = hoverRef.current;
      if (!h) return;
      const sel = editor.state.selection;
      const found = sel instanceof NodeRangeSelection && sel.from === h.pos && !!editor.view.dragging;
      startBlockDrag(editor, h.pos, e, { image: !found });
    };

    dom.addEventListener("keydown", onKey);
    host?.addEventListener("dragstart", onDragStart);
    return () => {
      dom.removeEventListener("keydown", onKey);
      host?.removeEventListener("dragstart", onDragStart);
    };
  }, [editor, meta]);

  const hidden = !hover || hover.type === "table";

  return (
    <DragHandle
      editor={editor}
      className="dd-grip"
      onNodeChange={onNodeChange as never}
      tippyOptions={tippyOptions}
    >
      <S.GripWrap
        style={{ transform: `translateY(${hover?.dy ?? 0}px)` }}
        onMouseLeave={(e) => {
          // 손잡이에서 글이 아닌 곳으로 나가면 치운다. 글로 돌아가면 그대로 둔다.
          if (openRef.current || blockDrag.source()) return;
          const to = e.relatedTarget;
          if (to instanceof Node && editor.view.dom.contains(to)) return;
          meta("hideDragHandle", true);
        }}
      >
        <S.Grip
          role="button"
          tabIndex={hidden ? -1 : 0}
          aria-label="블록 옮기기와 메뉴"
          aria-haspopup="menu"
          aria-expanded={open}
          $on={open}
          style={hidden ? { visibility: "hidden", pointerEvents: "none" } : undefined}
          onClick={toggle}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            toggle();
          }}
        >
          <DotsSixVertical size={16} weight="bold" />
        </S.Grip>
        {open && hover && !hidden && (
          <BlockMenu editor={editor} pos={hover.pos} onClose={() => shut(true)} />
        )}
      </S.GripWrap>
    </DragHandle>
  );
}
