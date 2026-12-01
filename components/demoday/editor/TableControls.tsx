import { ColumnsPlusLeft } from "@phosphor-icons/react/dist/csr/ColumnsPlusLeft";
import { ColumnsPlusRight } from "@phosphor-icons/react/dist/csr/ColumnsPlusRight";
import { DotsSixVertical } from "@phosphor-icons/react/dist/csr/DotsSixVertical";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import { RowsPlusBottom } from "@phosphor-icons/react/dist/csr/RowsPlusBottom";
import { RowsPlusTop } from "@phosphor-icons/react/dist/csr/RowsPlusTop";
import type { Editor } from "@tiptap/core";
import { Selection, type EditorState } from "@tiptap/pm/state";
import {
  CellSelection,
  TableMap,
  addColumn,
  addRow,
  deleteCellSelection,
  selectedRect,
} from "@tiptap/pm/tables";
import React, { useCallback, useEffect, useRef, useState } from "react";

import * as S from "styles/demoday/doc";

import { useCoarsePointer } from "./active";
import BlockMenu from "./BlockMenu";
import { blockDrag, startBlockDrag } from "./blocks";

/**
 * 표를 다루는 손잡이와 막대.
 *
 * 처음에는 "줄 추가 / 칸 추가 / 줄 삭제 / 칸 삭제 / 표 삭제" 다섯 단추만 있었다.
 * 써 보니 어느 줄, 어느 칸이 지워지는지 알 수 없었고 가운데 칸만 골라 지울 방법도
 * 없었다. 그래서 스프레드시트처럼 바꿨다: 줄과 칸마다 머리(손잡이)가 있고, 그것을
 * 눌러 고른 뒤에 고른 것을 지우거나 그 옆에 더한다. 지우는 단추에 손을 올리면
 * 누르기 전에 무엇이 사라지는지 표 위에 표시한다.
 *
 * 손잡이는 문서 안에 그리지 않는다. 문서(ProseMirror 가 관리하는 DOM)에 무언가를
 * 끼워 넣으면 편집기가 그것을 글의 변화로 읽는다. 표 위에 따로 한 겹을 얹고,
 * 표의 줄과 칸이 화면 어디에 있는지 재서 그 자리에 놓는다.
 *
 * 왼쪽 위 모서리에는 표를 통째로 다루는 손잡이가 있다. 다른 블록은 왼쪽 여백에
 * 손잡이가 서지만(BlockGrip), 표의 왼쪽은 줄 손잡이의 자리다. 스프레드시트에서
 * 모서리 칸이 "전체" 를 뜻하는 것처럼 모서리에 둔다.
 */

/** 지우기 전에 미리 보여줄 대상. */
export type TableMark = "row" | "col" | "table" | null;

export type TableSel = {
  /** cursor: 한 칸 안에 커서 · cols/rows: 칸·줄을 통째로 · cells: 여러 칸 · all: 표 전체 */
  mode: "cursor" | "cols" | "rows" | "cells" | "all";
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
  /** 표가 시작하는 자리(표 노드의 바로 앞). */
  tablePos: number;
};

/** 지금 고른 것이 표의 어디인가. 커서가 표 밖이면 null. */
export function tableSel(state: EditorState): TableSel | null {
  let rect: ReturnType<typeof selectedRect>;
  try {
    rect = selectedRect(state);
  } catch {
    return null;
  }
  const sel = state.selection;
  let mode: TableSel["mode"] = "cursor";
  if (sel instanceof CellSelection) {
    const col = sel.isColSelection();
    const row = sel.isRowSelection();
    mode = col && row ? "all" : col ? "cols" : row ? "rows" : "cells";
  }
  return {
    mode,
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    right: rect.right,
    width: rect.map.width,
    height: rect.map.height,
    tablePos: rect.tableStart - 1,
  };
}

type Box = { left: number; top: number; width: number; height: number };
type Geo = {
  pos: number;
  /** 표가 보이는 창(넘치면 이 안에서 옆으로 넘긴다). */
  wrap: Box;
  table: Box;
  cols: Box[];
  rows: Box[];
};
type Fade = Box & { side: "left" | "right" };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** 표의 DOM. 바깥 칸(넘치는 것을 가두는 칸)과 표 자체. */
function tableDom(editor: Editor, pos: number) {
  const dom = editor.view.nodeDOM(pos);
  if (!(dom instanceof HTMLElement)) return null;
  const table = dom instanceof HTMLTableElement ? dom : dom.querySelector("table");
  return table ? { wrap: dom, table } : null;
}

/** 화면의 표(바깥 칸)가 문서의 어디인가. */
function posOfWrapper(editor: Editor, wrapper: HTMLElement): number | null {
  try {
    const inside = editor.view.posAtDOM(wrapper, 0);
    const $pos = editor.state.doc.resolve(inside);
    for (let depth = $pos.depth; depth > 0; depth -= 1) {
      if ($pos.node(depth).type.name === "table") return $pos.before(depth);
    }
    const after = $pos.nodeAfter;
    return after?.type.name === "table" ? inside : null;
  } catch {
    return null;
  }
}

export default function TableControls({ editor, mark }: { editor: Editor; mark: TableMark }) {
  const layer = useRef<HTMLDivElement>(null);
  const coarse = useCoarsePointer();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [fades, setFades] = useState<Fade[]>([]);
  /** 마우스가 올라가 있는 표. 커서가 표 밖에 있어도 손잡이를 보여준다. */
  const hovered = useRef<number | null>(null);
  /** 모서리 메뉴가 열려 있는가. */
  const [menu, setMenu] = useState(false);
  /*
     메뉴를 열었거나 표를 끄는 동안에는 마우스가 표를 벗어나도 손잡이를 거두지
     않는다. 거두면 열어 둔 메뉴가 사라지고, 끌던 손잡이가 화면에서 없어져 끌기가
     끝났다는 신호를 받지 못한다.
  */
  const held = useRef<number | null>(null);

  // 손가락으로 누를 때는 28px, 마우스로는 18px. 보이는 막대는 그보다 가늘다.
  const HIT = coarse ? 28 : 18;
  const STRIP = coarse ? 22 : 16;

  const measure = useCallback(() => {
    const host = layer.current;
    if (!host || editor.isDestroyed) return;
    const base = host.getBoundingClientRect();
    const rel = (r: DOMRect): Box => ({
      left: Math.round(r.left - base.left),
      top: Math.round(r.top - base.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
    });

    /*
       옆으로 더 넘길 것이 있는 표에는 그쪽 가장자리를 흐리게 덮는다. 이 사이트는
       스크롤 막대를 숨기고 있어서, 표가 잘린 것인지 더 있는 것인지 알 길이 없다.
    */
    const nextFades: Fade[] = [];
    editor.view.dom.querySelectorAll<HTMLElement>(".tableWrapper").forEach((w) => {
      const more = w.scrollWidth - w.clientWidth;
      if (more <= 1) return;
      const r = rel(w.getBoundingClientRect());
      if (w.scrollLeft > 1) nextFades.push({ ...r, width: 26, side: "left" });
      if (w.scrollLeft < more - 1) {
        nextFades.push({ ...r, left: r.left + r.width - 26, width: 26, side: "right" });
      }
    });
    setFades((prev) => (same(prev, nextFades) ? prev : nextFades));

    const picked = editor.isFocused ? tableSel(editor.state) : null;
    const pos = picked?.tablePos ?? hovered.current ?? held.current;
    const dom = pos === null || !editor.isEditable ? null : tableDom(editor, pos);
    if (pos === null || !dom) {
      setGeo(null);
      return;
    }

    const cols: Box[] = [];
    const first = dom.table.rows[0];
    for (const cell of Array.from(first?.cells ?? [])) {
      const r = rel(cell.getBoundingClientRect());
      // 합친 칸은 걸친 칸 수만큼 고르게 나눈다. 붙여넣은 표에만 있다.
      const span = Math.max(cell.colSpan, 1);
      for (let i = 0; i < span; i += 1) {
        cols.push({ ...r, left: r.left + (r.width / span) * i, width: r.width / span });
      }
    }
    const next: Geo = {
      pos,
      wrap: rel(dom.wrap.getBoundingClientRect()),
      table: rel(dom.table.getBoundingClientRect()),
      cols,
      rows: Array.from(dom.table.rows).map((tr) => rel(tr.getBoundingClientRect())),
    };
    setGeo((prev) => (same(prev, next) ? prev : next));
  }, [editor]);

  // 한 화면 그리기에 한 번만 잰다. 글자 하나 칠 때마다 여러 번 재지 않게.
  const frame = useRef(0);
  const schedule = useCallback(() => {
    if (frame.current) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      measure();
    });
  }, [measure]);

  useEffect(() => {
    schedule();
    editor.on("transaction", schedule);
    editor.on("focus", schedule);
    editor.on("blur", schedule);
    window.addEventListener("resize", schedule);
    // 표를 옆으로 넘기면 손잡이도 따라가야 한다. scroll 은 위로 번지지 않아 잡아서 듣는다.
    const dom = editor.view.dom;
    dom.addEventListener("scroll", schedule, true);
    // 사진이 늦게 뜨면 아래 표가 밀린다. 글의 크기가 바뀌면 다시 잰다.
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    watch?.observe(dom);
    return () => {
      editor.off("transaction", schedule);
      editor.off("focus", schedule);
      editor.off("blur", schedule);
      window.removeEventListener("resize", schedule);
      dom.removeEventListener("scroll", schedule, true);
      watch?.disconnect();
      if (frame.current) window.cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [editor, schedule]);

  // 마우스가 표나 그 둘레(손잡이가 놓이는 자리)에 있는 동안 그 표를 기억한다.
  useEffect(() => {
    const area = layer.current?.parentElement;
    if (!area) return;
    let leaving = 0;
    const onMove = (e: MouseEvent) => {
      window.clearTimeout(leaving);
      let found: number | null = null;
      editor.view.dom.querySelectorAll<HTMLElement>(".tableWrapper").forEach((w) => {
        const r = w.getBoundingClientRect();
        if (
          e.clientX >= r.left - 30 &&
          e.clientX <= r.right + 26 &&
          e.clientY >= r.top - 26 &&
          e.clientY <= r.bottom + 28
        ) {
          found = posOfWrapper(editor, w);
        }
      });
      if (found !== hovered.current) {
        hovered.current = found;
        schedule();
      }
    };
    // 손잡이로 건너가다 잠깐 벗어나는 일이 있다. 바로 거두지 않고 조금 기다린다.
    const onLeave = () => {
      window.clearTimeout(leaving);
      leaving = window.setTimeout(() => {
        if (hovered.current === null) return;
        hovered.current = null;
        schedule();
      }, 180);
    };
    area.addEventListener("mousemove", onMove);
    area.addEventListener("mouseleave", onLeave);
    return () => {
      window.clearTimeout(leaving);
      area.removeEventListener("mousemove", onMove);
      area.removeEventListener("mouseleave", onLeave);
    };
  }, [editor, schedule]);

  // 끌기가 끝나면 붙잡아 둔 것을 놓는다.
  useEffect(
    () =>
      blockDrag.onEnd(() => {
        if (held.current === null) return;
        held.current = null;
        schedule();
      }),
    [schedule],
  );

  // 표가 사라지면(손잡이가 걷히면) 열어 둔 메뉴도 닫는다.
  useEffect(() => {
    if (!geo && menu) setMenu(false);
  }, [geo, menu]);

  const fadeEls = fades.map((f, i) => (
    <S.TableFade key={`${f.side}-${i}`} $side={f.side} style={f} aria-hidden />
  ));

  if (!geo) return <S.TableLayer ref={layer}>{fadeEls}</S.TableLayer>;

  const sel = editor.isFocused ? tableSel(editor.state) : null;
  const here = sel && sel.tablePos === geo.pos ? sel : null;
  const table = editor.state.doc.nodeAt(geo.pos);
  const ok = table?.type.name === "table";

  /** 손잡이를 누르면 그 줄이나 칸을 통째로 고른다. Shift 를 누르면 고른 데서 거기까지. */
  const pick = (kind: "col" | "row", index: number, extend: boolean) => {
    const { state, view } = editor;
    const node = state.doc.nodeAt(geo.pos);
    if (!node || node.type.name !== "table") return;
    const map = TableMap.get(node);
    const start = geo.pos + 1;
    const cell = (row: number, col: number) =>
      state.doc.resolve(start + map.map[row * map.width + col]);

    let from = index;
    const cur = tableSel(state);
    if (
      extend &&
      cur &&
      cur.tablePos === geo.pos &&
      state.selection instanceof CellSelection &&
      ((kind === "col" && cur.mode === "cols") || (kind === "row" && cur.mode === "rows"))
    ) {
      const anchor = map.findCell(state.selection.$anchorCell.pos - start);
      from = kind === "col" ? anchor.left : anchor.top;
    }
    const next =
      kind === "col"
        ? CellSelection.colSelection(cell(0, from), cell(0, index))
        : CellSelection.rowSelection(cell(from, 0), cell(index, 0));
    view.dispatch(state.tr.setSelection(next));
    view.focus();
  };

  /** 맨 끝에 줄이나 칸을 하나 더한다. 커서는 새로 생긴 첫 칸에 둔다. */
  const addEnd = (kind: "col" | "row") => {
    const { state, view } = editor;
    const node = state.doc.nodeAt(geo.pos);
    if (!node || node.type.name !== "table") return;
    const map = TableMap.get(node);
    const start = geo.pos + 1;
    const rect = { map, tableStart: start, table: node, left: 0, top: 0, right: map.width, bottom: map.height };
    const tr = kind === "col" ? addColumn(state.tr, rect, map.width) : addRow(state.tr, rect, map.height);
    const grown = tr.doc.nodeAt(geo.pos);
    if (grown) {
      const m = TableMap.get(grown);
      const at = kind === "col" ? m.map[m.width - 1] : m.map[(m.height - 1) * m.width];
      try {
        tr.setSelection(Selection.near(tr.doc.resolve(start + at + 1)));
      } catch {
        // 커서를 못 놓아도 줄은 생겼다.
      }
    }
    view.dispatch(tr);
    view.focus();
  };

  // 표가 창보다 넓으면 보이는 부분에만 그린다.
  const viewL = geo.wrap.left;
  const viewR = geo.wrap.left + geo.wrap.width;
  const clip = (b: Box): Box | null => {
    const left = Math.max(b.left, viewL);
    const right = Math.min(b.left + b.width, viewR);
    return right - left < 10 ? null : { ...b, left, width: right - left };
  };

  const base = layer.current?.getBoundingClientRect();
  // 화면 밖으로 나가면 화면 전체가 옆으로 밀린다. 가장자리 안쪽에 붙잡아 둔다.
  const minLeft = base ? 2 - base.left : -HIT;
  const maxRight = base ? window.innerWidth - 2 - base.left : viewR + STRIP + 4;

  const colOn = (i: number) =>
    !!here && (here.mode === "cols" || here.mode === "all") && i >= here.left && i < here.right;
  const rowOn = (i: number) =>
    !!here && (here.mode === "rows" || here.mode === "all") && i >= here.top && i < here.bottom;

  // 지우기 전에 보여줄 자리: 지금 고른 줄들, 칸들, 또는 표 전체.
  let marked: Box | null = null;
  if (mark && here) {
    const visible = clip(geo.table);
    if (mark === "table") marked = visible;
    else if (mark === "row" && visible) {
      const a = geo.rows[here.top];
      const b = geo.rows[here.bottom - 1];
      if (a && b) marked = { ...visible, top: a.top, height: b.top + b.height - a.top };
    } else if (mark === "col") {
      const a = geo.cols[here.left];
      const b = geo.cols[here.right - 1];
      if (a && b) {
        marked = clip({ left: a.left, width: b.left + b.width - a.left, top: geo.table.top, height: geo.table.height });
      }
    }
  }

  const keep = (e: React.SyntheticEvent) => e.preventDefault();
  const visibleTable = clip(geo.table);
  /*
     띠의 누르는 자리는 표에 붙여 둔다(보이는 띠는 그 안에서 3px 떨어져 있다).
     틈이 있으면 마우스가 표에서 띠로 건너가는 사이에 이 항목을 벗어난 것이 된다.
  */
  const GAP = 3;
  const stripLeft = Math.min(Math.min(geo.table.left + geo.table.width, viewR), maxRight - STRIP - GAP);
  const handleLeft = Math.max(viewL - HIT - 2, minLeft);

  const closeMenu = () => {
    setMenu(false);
    held.current = null;
  };

  return (
    <S.TableLayer ref={layer}>
      {fadeEls}

      {ok &&
        geo.cols.map((c, i) => {
          const box = clip(c);
          if (!box) return null;
          return (
            <S.TableHandle
              key={`c${i}`}
              type="button"
              $kind="col"
              $on={colOn(i)}
              aria-label={`${i + 1}번째 칸 고르기`}
              aria-pressed={colOn(i)}
              style={{ left: box.left, top: geo.table.top - HIT - 2, width: box.width, height: HIT }}
              onMouseDown={keep}
              onClick={(e) => pick("col", i, e.shiftKey)}
            >
              <i />
            </S.TableHandle>
          );
        })}

      {ok &&
        geo.rows.map((r, i) => (
          <S.TableHandle
            key={`r${i}`}
            type="button"
            $kind="row"
            $on={rowOn(i)}
            aria-label={`${i + 1}번째 줄 고르기`}
            aria-pressed={rowOn(i)}
            style={{ left: handleLeft, top: r.top, width: HIT, height: r.height }}
            onMouseDown={keep}
            onClick={(e) => pick("row", i, e.shiftKey)}
          >
            <i />
          </S.TableHandle>
        ))}

      {ok && (
        <S.TableStrip
          type="button"
          $kind="col"
          aria-label="맨 끝에 칸 추가"
          style={{
            left: stripLeft,
            top: geo.table.top,
            width: STRIP + GAP,
            height: geo.table.height,
          }}
          onMouseDown={keep}
          onClick={() => addEnd("col")}
        >
          <Plus size={12} weight="bold" />
        </S.TableStrip>
      )}
      {ok && visibleTable && (
        <S.TableStrip
          type="button"
          $kind="row"
          aria-label="맨 아래에 줄 추가"
          style={{
            left: visibleTable.left,
            top: geo.table.top + geo.table.height,
            width: visibleTable.width,
            height: STRIP + GAP,
          }}
          onMouseDown={keep}
          onClick={() => addEnd("row")}
        >
          <Plus size={12} weight="bold" />
        </S.TableStrip>
      )}

      {ok && (
        <S.TableCorner
          style={{ left: handleLeft, top: geo.table.top - HIT - 2, width: HIT, height: HIT }}
        >
          <S.Grip
            role="button"
            tabIndex={0}
            draggable
            aria-label="표 옮기기와 메뉴"
            aria-haspopup="menu"
            aria-expanded={menu}
            $on={menu}
            style={{ width: "100%", height: "100%" }}
            onDragStart={(e) => {
              setMenu(false);
              held.current = geo.pos;
              startBlockDrag(editor, geo.pos, e.nativeEvent);
            }}
            onClick={() => {
              if (menu) closeMenu();
              else {
                held.current = geo.pos;
                setMenu(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              held.current = geo.pos;
              setMenu((v) => !v);
            }}
          >
            <DotsSixVertical size={coarse ? 16 : 14} weight="bold" />
          </S.Grip>
          {menu && <BlockMenu editor={editor} pos={geo.pos} onClose={closeMenu} />}
        </S.TableCorner>
      )}

      {marked && <S.TableMarked style={marked} aria-hidden />}
    </S.TableLayer>
  );
}

/* ─── 막대 ─────────────────────────────────────────────────────────────── */

/**
 * 표 막대에 놓일 단추들. 무엇을 골랐느냐에 따라 달라진다.
 *
 * - 한 칸 안에 커서: 그 칸의 위·아래·왼쪽·오른쪽에 더하기, 그 줄·칸·표 지우기
 * - 칸을 통째로: 왼쪽·오른쪽에 칸 더하기, 고른 칸 지우기
 * - 줄을 통째로: 위·아래에 줄 더하기, 고른 줄 지우기
 * - 여러 칸: 내용 지우기, 걸친 줄·칸 지우기
 *
 * 마지막 남은 줄이나 칸은 지울 수 없다(표가 사라진다). 그때는 "표 삭제" 를 준다.
 */
export function TableBarTools({
  editor,
  onMark,
}: {
  editor: Editor;
  onMark: (mark: TableMark) => void;
}) {
  const sel = tableSel(editor.state);
  if (!sel) return null;

  const keep = (e: React.SyntheticEvent) => e.preventDefault();
  const rows = sel.bottom - sel.top;
  const cols = sel.right - sel.left;
  const allRows = rows >= sel.height;
  const allCols = cols >= sel.width;
  const n = (count: number, word: string) => (count > 1 ? `${word} ${count}개 삭제` : `${word} 삭제`);

  const icon = (label: string, glyph: React.ReactNode, run: () => void) => (
    <S.BubbleIcon type="button" aria-label={label} onMouseDown={keep} onClick={run}>
      {glyph}
      <span role="tooltip">{label}</span>
    </S.BubbleIcon>
  );
  const text = (label: string, run: () => void, opts: { danger?: boolean; mark?: TableMark } = {}) => (
    <S.BubbleText
      type="button"
      $danger={opts.danger}
      onMouseDown={keep}
      onMouseEnter={() => onMark(opts.mark ?? null)}
      onMouseLeave={() => onMark(null)}
      onFocus={() => onMark(opts.mark ?? null)}
      onBlur={() => onMark(null)}
      onClick={() => {
        onMark(null);
        run();
      }}
    >
      {label}
    </S.BubbleText>
  );

  const chain = () => editor.chain().focus();

  /**
   * 줄이나 칸을 지운다. 지운 뒤에는 커서를 그 자리에 남은 칸에 둔다.
   *
   * 그냥 지우면 커서가 지워진 칸과 함께 표 밖으로 밀려나는 일이 있다(맨 아래 줄을
   * 지우면 표 아래 문단으로 간다). 그러면 손잡이와 막대가 사라져서, 이어서 하나
   * 더 지우려면 표를 다시 눌러야 한다.
   */
  const remove = (kind: "row" | "col") => () => {
    const c = chain();
    if (kind === "row") c.deleteRow();
    else c.deleteColumn();
    c.command(({ tr }) => {
      const table = tr.doc.nodeAt(sel.tablePos);
      if (!table || table.type.name !== "table") return true;
      const map = TableMap.get(table);
      const row = Math.min(sel.top, map.height - 1);
      const col = Math.min(sel.left, map.width - 1);
      const cell = sel.tablePos + 1 + map.map[row * map.width + col];
      try {
        tr.setSelection(Selection.near(tr.doc.resolve(cell + 1)));
      } catch {
        // 커서를 못 놓아도 지워졌다.
      }
      return true;
    }).run();
  };
  const dropTable = text("표 삭제", () => chain().deleteTable().run(), { danger: true, mark: "table" });
  const clear = text("내용 지우기", () => {
    deleteCellSelection(editor.state, editor.view.dispatch);
    editor.view.focus();
  });

  if (sel.mode === "cols") {
    return (
      <>
        {text("왼쪽에 칸 추가", () => chain().addColumnBefore().run())}
        {text("오른쪽에 칸 추가", () => chain().addColumnAfter().run())}
        <S.BubbleGap />
        {allCols
          ? dropTable
          : text(n(cols, "칸"), remove("col"), { danger: true, mark: "col" })}
      </>
    );
  }
  if (sel.mode === "rows") {
    return (
      <>
        {text("위에 줄 추가", () => chain().addRowBefore().run())}
        {text("아래에 줄 추가", () => chain().addRowAfter().run())}
        <S.BubbleGap />
        {allRows
          ? dropTable
          : text(n(rows, "줄"), remove("row"), { danger: true, mark: "row" })}
      </>
    );
  }
  if (sel.mode === "cells" || sel.mode === "all") {
    return (
      <>
        {clear}
        <S.BubbleGap />
        {!allRows && text(n(rows, "줄"), remove("row"), { danger: true, mark: "row" })}
        {!allCols && text(n(cols, "칸"), remove("col"), { danger: true, mark: "col" })}
        {(sel.mode === "all" || (allRows && allCols)) && dropTable}
      </>
    );
  }

  return (
    <>
      {icon("위에 줄", <RowsPlusTop size={19} />, () => chain().addRowBefore().run())}
      {icon("아래에 줄", <RowsPlusBottom size={19} />, () => chain().addRowAfter().run())}
      {icon("왼쪽에 칸", <ColumnsPlusLeft size={19} />, () => chain().addColumnBefore().run())}
      {icon("오른쪽에 칸", <ColumnsPlusRight size={19} />, () => chain().addColumnAfter().run())}
      <S.BubbleGap />
      {sel.height > 1 && text("이 줄 삭제", remove("row"), { danger: true, mark: "row" })}
      {sel.width > 1 && text("이 칸 삭제", remove("col"), { danger: true, mark: "col" })}
      {dropTable}
    </>
  );
}
