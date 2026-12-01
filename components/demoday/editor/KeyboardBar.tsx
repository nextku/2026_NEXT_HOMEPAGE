import { ArrowClockwise } from "@phosphor-icons/react/dist/csr/ArrowClockwise";
import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { ArrowDown } from "@phosphor-icons/react/dist/csr/ArrowDown";
import { ArrowLineDown } from "@phosphor-icons/react/dist/csr/ArrowLineDown";
import { ArrowUp } from "@phosphor-icons/react/dist/csr/ArrowUp";
import { CheckSquare } from "@phosphor-icons/react/dist/csr/CheckSquare";
import { CopySimple } from "@phosphor-icons/react/dist/csr/CopySimple";
import { ImageSquare } from "@phosphor-icons/react/dist/csr/ImageSquare";
import { ListBullets } from "@phosphor-icons/react/dist/csr/ListBullets";
import { ListNumbers } from "@phosphor-icons/react/dist/csr/ListNumbers";
import { Table } from "@phosphor-icons/react/dist/csr/Table";
import { TextB } from "@phosphor-icons/react/dist/csr/TextB";
import { TextHTwo } from "@phosphor-icons/react/dist/csr/TextHTwo";
import { TextItalic } from "@phosphor-icons/react/dist/csr/TextItalic";
import { Trash } from "@phosphor-icons/react/dist/csr/Trash";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

import * as S from "styles/demoday/doc";

import { useActiveEditor, useCoarsePointer } from "./active";
import { currentBlockPos, deleteBlock, duplicateBlock, moveBlock } from "./blocks";

/**
 * 화면 자판 위의 서식 막대.
 *
 * 휴대폰에는 글을 고르면 뜨는 선택 막대를 쓰기 어렵다(글을 고르는 것부터가
 * 어렵다). '/' 를 쳐서 고르는 것도 자판을 두 번 바꿔야 한다. 그래서 자주 쓰는
 * 서식을 자판 바로 위에 한 줄로 둔다.
 *
 * 막대는 화면에 하나다. 지금 커서가 있는 항목의 편집기에 일을 시킨다(active.ts).
 */
export default function KeyboardBar() {
  const active = useActiveEditor();
  const coarse = useCoarsePointer();
  const on = !!active && coarse;
  const inset = useKeyboardInset(on);

  // 굵게를 켠 채인지, 되돌릴 것이 있는지는 글이 바뀔 때마다 달라진다.
  const [, tick] = useState(0);
  useEffect(() => {
    if (!active || !coarse) return;
    const update = () => tick((n) => n + 1);
    active.editor.on("transaction", update);
    return () => {
      active.editor.off("transaction", update);
    };
  }, [active, coarse]);

  /*
     실패 알림이 서식 막대 바로 위에 놓이도록, 화면 아래에서 막대 윗변까지의
     높이를 재서 적어 둔다. 자판 높이도 탭 바 유무도 기기마다 달라서 셈으로
     맞추지 않고 그려진 자리를 잰다.
  */
  const wrapRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!on || !el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      const height = document.documentElement.clientHeight;
      document.documentElement.style.setProperty("--dd-kb", `${Math.max(0, Math.round(height - top))}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      document.documentElement.style.removeProperty("--dd-kb");
    };
  }, [on, inset]);

  if (!active || !coarse) return null;
  const editor = active.editor;

  /*
     누르는 순간 커서가 편집기를 떠나지 않게 한다. 떠나면 자판이 내려갔다가 다시
     올라오면서 화면이 출렁인다. 눌린 뒤의 일은 click 에서 한다.
  */
  const keep = (e: React.SyntheticEvent) => e.preventDefault();

  const tool = (
    label: string,
    icon: React.ReactNode,
    run: () => void,
    opts: { on?: boolean; disabled?: boolean } = {},
  ) => (
    <S.KeyTool
      type="button"
      aria-label={label}
      aria-pressed={opts.on === undefined ? undefined : opts.on}
      disabled={opts.disabled}
      $on={!!opts.on}
      onPointerDown={keep}
      onMouseDown={keep}
      onClick={run}
    >
      {icon}
    </S.KeyTool>
  );

  const inTable = editor.isActive("table");

  /*
     블록을 옮기고, 하나 더 만들고, 지우는 단추. 마우스가 있는 화면에서는 블록
     왼쪽의 손잡이를 끌거나 눌러서 하는 일인데, 손가락으로는 끌기가 되지 않는
     기기가 많고 손잡이도 작다. 커서가 든 블록에 대해 여기서 한다.
  */
  const blockPos = currentBlockPos(editor.state);
  const blockIndex = blockPos === null ? -1 : editor.state.doc.resolve(blockPos).index(0);
  const onBlock = (run: (pos: number) => void) => () => {
    const pos = currentBlockPos(editor.state);
    if (pos === null) return;
    run(pos);
    editor.view.focus();
  };

  return (
    <S.KeyWrap
      ref={wrapRef}
      style={{
        transform: inset > 0 ? `translateY(${-inset}px)` : undefined,
        // 자판이 올라와 있으면 홈 막대 자리는 자판이 이미 덮고 있다.
        bottom: inset > 0 ? 6 : undefined,
      }}
    >
      <S.KeyBar role="toolbar" aria-label="서식">
        <S.KeyScroll>
          {tool("굵게", <TextB size={21} weight="bold" />, () => editor.chain().focus().toggleBold().run(), {
            on: editor.isActive("bold"),
          })}
          {tool("기울임", <TextItalic size={21} />, () => editor.chain().focus().toggleItalic().run(), {
            on: editor.isActive("italic"),
          })}
          {tool("소제목", <TextHTwo size={21} />, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), {
            on: editor.isActive("heading"),
          })}
          {tool("글머리 목록", <ListBullets size={21} />, () => editor.chain().focus().toggleBulletList().run(), {
            on: editor.isActive("bulletList"),
          })}
          {tool("번호 목록", <ListNumbers size={21} />, () => editor.chain().focus().toggleOrderedList().run(), {
            on: editor.isActive("orderedList"),
          })}
          {tool("체크 목록", <CheckSquare size={21} />, () => editor.chain().focus().toggleTaskList().run(), {
            on: editor.isActive("taskList"),
          })}
          {tool("사진", <ImageSquare size={21} />, () => active.pickImage())}
          {tool(
            "표",
            <Table size={21} />,
            () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
            // 표 안에 표를 또 넣지 않는다.
            { disabled: inTable },
          )}
          {tool("블록 위로 옮기기", <ArrowUp size={21} />, onBlock((pos) => moveBlock(editor, pos, -1)), {
            disabled: blockIndex <= 0,
          })}
          {tool("블록 아래로 옮기기", <ArrowDown size={21} />, onBlock((pos) => moveBlock(editor, pos, 1)), {
            disabled: blockIndex < 0 || blockIndex >= editor.state.doc.childCount - 1,
          })}
          {tool("블록 복제", <CopySimple size={21} />, onBlock((pos) => duplicateBlock(editor, pos)), {
            disabled: blockIndex < 0,
          })}
          {tool("블록 삭제", <Trash size={21} />, onBlock((pos) => deleteBlock(editor, pos)), {
            disabled: blockIndex < 0,
          })}
          {tool("되돌리기", <ArrowCounterClockwise size={21} />, () => editor.chain().focus().undo().run(), {
            disabled: !editor.can().undo(),
          })}
          {tool("다시 하기", <ArrowClockwise size={21} />, () => editor.chain().focus().redo().run(), {
            disabled: !editor.can().redo(),
          })}
        </S.KeyScroll>
        {/* 자판 내리기는 넘겨도 늘 보이는 자리에 둔다. */}
        <S.KeyTool
          type="button"
          aria-label="자판 내리기"
          $on={false}
          $edge
          onPointerDown={keep}
          onMouseDown={keep}
          onClick={() => editor.commands.blur()}
        >
          <ArrowLineDown size={21} />
        </S.KeyTool>
      </S.KeyBar>
    </S.KeyWrap>
  );
}

/**
 * 화면 자판이 가린 높이.
 *
 * 아래에 붙인(fixed) 것은 자판이 올라와도 제자리에 남아 자판 뒤로 숨는다. 눈에
 * 보이는 영역(visualViewport)이 얼마나 줄었는지 재서 그만큼 올린다. 화면을 밀어
 * 올린 만큼(offsetTop)도 함께 뺀다 - 아이폰은 자판이 뜨면 화면을 위로 민다.
 *
 * 이 값을 못 얻는 브라우저에서는 0 이다. 막대가 화면 맨 아래에 그대로 놓인다.
 */
function useKeyboardInset(on: boolean) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!on || !vv) {
      setInset(0);
      return;
    }
    const update = () => {
      const layout = document.documentElement.clientHeight;
      // 주소창이 접히고 펴질 때의 몇 픽셀은 자판이 아니다.
      const gap = Math.round(layout - vv.height - vv.offsetTop);
      setInset(gap > 60 ? gap : 0);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [on]);

  return inset;
}
