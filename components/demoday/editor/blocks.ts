import { Extension, type Editor } from "@tiptap/core";
import { NodeRangeSelection } from "@tiptap/extension-node-range";
import { Slice, type Node as PMNode } from "@tiptap/pm/model";
import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";

/**
 * 블록을 통째로 다루는 동작들.
 *
 * 여기서 "블록" 은 항목 바로 아래에 놓인 한 덩어리다. 문단, 제목, 목록 전체,
 * 인용, 코드, 사진, 표, 구분선. 목록의 한 줄이 아니라 목록 전체가 한 블록이다 -
 * 손잡이가 잡는 단위와 자판(Alt+화살표)이 옮기는 단위가 같아야 헷갈리지 않는다.
 *
 * 손잡이의 메뉴, 자판 단축키, 휴대폰의 서식 막대가 같은 함수를 부른다.
 */

/** 커서가 든 블록이 시작하는 자리. 블록을 못 찾으면 null. */
export function currentBlockPos(state: EditorState): number | null {
  const { $from } = state.selection;
  // 사진이나 구분선을 통째로 고른 경우에는 커서가 블록 "안" 이 아니라 앞에 있다.
  if ($from.depth === 0) return state.doc.nodeAt($from.pos) ? $from.pos : null;
  return $from.before(1);
}

const blockAt = (state: EditorState, pos: number): PMNode | null => {
  if (pos < 0 || pos > state.doc.content.size) return null;
  const $pos = state.doc.resolve(pos);
  return $pos.depth === 0 ? $pos.nodeAfter : null;
};

/** 옮긴 뒤에도 커서가 그 블록의 같은 자리에 있게 한다. 못 놓으면 가까운 곳에. */
function keepCursor(tr: Transaction, blockPos: number, offset: number, size: number) {
  const at = Math.min(blockPos + Math.max(offset, 1), blockPos + size - 1);
  try {
    tr.setSelection(Selection.near(tr.doc.resolve(at)));
  } catch {
    // 커서를 못 놓아도 블록은 옮겨졌다.
  }
}

/**
 * 블록을 한 칸 위나 아래로 옮긴다.
 *
 * 지우고 다시 넣는 것을 한 번의 변경으로 보낸다. 둘로 나누면 함께 쓰는 사람
 * 화면에서 블록이 잠깐 사라졌다 나타나고, 사이에 끊기면 지워진 채로 남는다.
 */
export function moveBlock(editor: Editor, pos: number, dir: -1 | 1): boolean {
  const { state, view } = editor;
  const node = blockAt(state, pos);
  if (!node) return false;
  const $pos = state.doc.resolve(pos);
  const index = $pos.index(0);
  const target = index + dir;
  if (target < 0 || target >= state.doc.childCount) return false;

  const offset = state.selection.from - pos;
  const other = state.doc.child(target);
  const tr = state.tr;
  tr.delete(pos, pos + node.nodeSize);
  // 위로 가면 앞 블록의 앞에, 아래로 가면 뒤 블록의 뒤에 놓인다.
  const to = dir < 0 ? pos - other.nodeSize : pos + other.nodeSize;
  tr.insert(to, node);
  keepCursor(tr, to, offset, node.nodeSize);
  view.dispatch(tr.scrollIntoView());
  return true;
}

/** 블록을 바로 아래에 하나 더 만든다. */
export function duplicateBlock(editor: Editor, pos: number): boolean {
  const { state, view } = editor;
  const node = blockAt(state, pos);
  if (!node) return false;
  const at = pos + node.nodeSize;
  const tr = state.tr.insert(at, node.copy(node.content));
  keepCursor(tr, at, 1, node.nodeSize);
  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * 블록을 지운다.
 *
 * 하나 남은 블록을 지우면 항목이 비는데, 문서는 블록이 하나는 있어야 한다.
 * 그때는 빈 문단으로 바꾼다.
 */
export function deleteBlock(editor: Editor, pos: number): boolean {
  const { state, view } = editor;
  const node = blockAt(state, pos);
  if (!node) return false;
  const end = pos + node.nodeSize;
  const tr = state.tr;
  if (state.doc.childCount === 1) {
    tr.replaceWith(pos, end, state.schema.nodes.paragraph.create());
  } else {
    tr.delete(pos, end);
  }
  try {
    tr.setSelection(Selection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1));
  } catch {
    // 커서를 못 놓아도 지워졌다.
  }
  view.dispatch(tr.scrollIntoView());
  return true;
}

export type BlockKind =
  | "paragraph"
  | "heading1"
  | "heading2"
  | "heading3"
  | "bulletList"
  | "orderedList"
  | "taskList"
  | "blockquote";

/** 글로 된 블록인가. 사진, 표, 구분선, 코드는 다른 종류로 바꿀 수 없다. */
export const isTextBlock = (name: string | null | undefined) =>
  !!name &&
  ["paragraph", "heading", "bulletList", "orderedList", "taskList", "blockquote"].includes(name);

/**
 * 블록의 종류를 바꾼다.
 *
 * 먼저 그 블록의 글 전체를 고르고 본문으로 풀어낸 뒤(목록과 인용의 껍질을 벗긴다)
 * 새 종류를 입힌다. 바로 입히면 목록 안의 제목처럼 겹친 모양이 생긴다.
 */
export function turnBlockInto(editor: Editor, pos: number, kind: BlockKind): boolean {
  const { state } = editor;
  const node = blockAt(state, pos);
  if (!node || !isTextBlock(node.type.name)) return false;

  const first = Selection.findFrom(state.doc.resolve(pos + 1), 1, true);
  const last = Selection.findFrom(state.doc.resolve(pos + node.nodeSize - 1), -1, true);
  if (!first || !last) return false;

  const chain = editor
    .chain()
    .focus()
    .command(({ tr }) => {
      tr.setSelection(TextSelection.create(tr.doc, first.from, last.to));
      return true;
    })
    .clearNodes();

  switch (kind) {
    case "heading1":
      chain.setNode("heading", { level: 1 });
      break;
    case "heading2":
      chain.setNode("heading", { level: 2 });
      break;
    case "heading3":
      chain.setNode("heading", { level: 3 });
      break;
    case "bulletList":
      chain.toggleBulletList();
      break;
    case "orderedList":
      chain.toggleOrderedList();
      break;
    case "taskList":
      chain.toggleTaskList();
      break;
    case "blockquote":
      chain.setBlockquote();
      break;
    default:
      break;
  }
  // 고른 채로 두면 다음에 친 글자가 블록 전체를 지운다. 끝에 커서를 둔다.
  return chain
    .command(({ tr }) => {
      tr.setSelection(Selection.near(tr.doc.resolve(tr.selection.to), -1));
      return true;
    })
    .run();
}

/**
 * Alt+↑ / Alt+↓ 로 커서가 든 블록을 옮긴다.
 *
 * 손잡이를 끄는 것은 마우스가 있어야 한다. 자판만 쓰는 사람과, 긴 글에서 블록
 * 하나를 한두 칸 옮기려는 사람에게는 이쪽이 빠르다.
 */
export const BlockMove = Extension.create({
  name: "blockMove",

  addKeyboardShortcuts() {
    const move = (dir: -1 | 1) => () => {
      const pos = currentBlockPos(this.editor.state);
      // 못 옮겼어도 글쇠는 먹은 것으로 한다. 커서가 줄을 넘어가 버리면 더 헷갈린다.
      if (pos !== null) moveBlock(this.editor, pos, dir);
      return true;
    };
    return { "Alt-ArrowUp": move(-1), "Alt-ArrowDown": move(1) };
  },
});

/* ─── 끌어 옮기기 ──────────────────────────────────────────────────────── */

/*
   트래커는 항목마다 편집기가 따로 있다. 끌던 블록을 다른 항목에 놓으면 받는 쪽
   편집기는 무엇이 끌려왔는지 모른다(끄는 쪽만 안다). 그래서 지금 어느 편집기에서
   끌고 있는지를 여기 적어 두고, 받는 쪽이 그것을 보고 가져온다.

   놓는 일도 편집기에 맡기지 않고 여기서 한다. 편집기는 "들어갈 수 있는 가장 가까운
   자리" 에 넣어서, 문단을 목록 위에 놓으면 목록의 한 줄 안으로, 표 위에 놓으면 칸
   안으로 들어간다. 손잡이가 옮기는 것은 항목 바로 아래의 블록이므로, 놓이는 자리도
   블록과 블록 사이로만 잡는다.
*/
let dragSource: Editor | null = null;
let dragOff: (() => void) | null = null;
const endListeners = new Set<() => void>();

export const blockDrag = {
  /** 끌기가 시작됐다. 끝나는 것은 스스로 알아챈다. */
  start(editor: Editor) {
    blockDrag.end();
    dragSource = editor;
    // 놓일 자리는 우리가 그린다(dropBlock). 편집기가 그리는 줄은 그동안 숨긴다.
    document.documentElement.setAttribute("data-dd-block-drag", "");

    /*
       끌기가 끝났음을 세 가지로 듣는다. dragend 는 끌던 손잡이가 그 사이에 화면에서
       사라지면 오지 않는다. 그럴 때도 마우스가 다시 움직이면(끄는 동안에는 마우스
       이벤트가 오지 않는다) 끝난 것이다. 놓는 쪽이 먼저 일하도록 한 박자 늦춘다.
    */
    const stop = () => window.setTimeout(() => blockDrag.end(), 0);
    // 단추를 뗀 채로 움직일 때만 끝난 것으로 본다. 누른 채면 아직 끄는 중이다.
    const onMove = (e: MouseEvent) => {
      if (e.buttons === 0) stop();
    };
    window.addEventListener("dragend", stop, true);
    window.addEventListener("drop", stop, true);
    window.addEventListener("mousemove", onMove, true);
    dragOff = () => {
      window.removeEventListener("dragend", stop, true);
      window.removeEventListener("drop", stop, true);
      window.removeEventListener("mousemove", onMove, true);
    };
  },

  end() {
    const editor = dragSource;
    dragOff?.();
    dragOff = null;
    dragSource = null;
    if (!editor) return;
    document.documentElement.removeAttribute("data-dd-block-drag");

    if (!editor.isDestroyed) {
      const { view } = editor;
      /*
         라이브러리는 끌기를 시작하며 "지금 끄는 것" 을 편집기에 적어 두는데, 놓지
         않고 그만두면 지우지 않는다. 남아 있으면 다음에 바깥에서 끌어다 놓은 글
         대신 이 블록이 들어간다.
      */
      view.dragging = null;
      // 블록을 통째로 고른 채로 두지 않는다. 그 상태로 글자를 치면 블록이 지워진다.
      const sel = view.state.selection;
      if (sel instanceof NodeRangeSelection) {
        try {
          const at = Math.min(sel.from + 1, view.state.doc.content.size);
          view.dispatch(view.state.tr.setSelection(Selection.near(view.state.doc.resolve(at))));
        } catch {
          // 커서를 못 놓아도 끌기는 끝났다.
        }
      }
    }
    endListeners.forEach((fn) => fn());
  },

  source: () => dragSource,

  /** 끌기가 끝나면 부른다(놓일 자리의 줄을 지우는 데 쓴다). */
  onEnd(fn: () => void) {
    endListeners.add(fn);
    return () => {
      endListeners.delete(fn);
    };
  },
};

/**
 * 블록 하나를 끌기 시작한다.
 *
 * 라이브러리의 손잡이는 마우스 높이에서 오른쪽으로 훑어 블록을 찾는다. 손잡이가
 * 블록의 높이 밖에 있으면(표의 손잡이는 표 왼쪽 위 모서리에 있다) 찾지 못한다.
 * 어느 블록인지는 이미 알고 있으므로 그 자리로 직접 정한다.
 */
export function startBlockDrag(
  editor: Editor,
  pos: number,
  event: DragEvent,
  opts: { image?: boolean } = {},
): boolean {
  const { view, state } = editor;
  const node = blockAt(state, pos);
  if (!node || !event.dataTransfer) return false;

  const selection = NodeRangeSelection.create(state.doc, pos, pos + node.nodeSize);
  if (opts.image !== false) {
    const dom = view.nodeDOM(pos);
    event.dataTransfer.clearData();
    if (dom instanceof HTMLElement) event.dataTransfer.setDragImage(dom, 0, 0);
  }
  // 파이어폭스는 실린 것이 없으면 끌기를 시작하지 않는다.
  event.dataTransfer.setData("application/x-dd-block", "1");
  event.dataTransfer.effectAllowed = "move";
  view.dragging = { slice: selection.content(), move: true };
  if (!state.selection.eq(selection)) view.dispatch(state.tr.setSelection(selection));
  blockDrag.start(editor);
  return true;
}

/**
 * 이 높이에 놓으면 어느 블록 앞에 들어가는가.
 *
 * 블록마다 가운데 높이를 기준으로 가른다. 가운데보다 위면 그 블록 앞, 아래면 뒤다.
 * y 는 놓일 자리를 보여줄 줄의 높이(화면 기준)다.
 */
export function blockDropAt(editor: Editor, clientY: number): { pos: number; y: number } | null {
  const { view, state } = editor;
  const boxes: { pos: number; end: number; top: number; bottom: number }[] = [];
  state.doc.forEach((node, offset) => {
    const dom = view.nodeDOM(offset);
    if (!(dom instanceof HTMLElement)) return;
    const r = dom.getBoundingClientRect();
    boxes.push({ pos: offset, end: offset + node.nodeSize, top: r.top, bottom: r.bottom });
  });
  if (boxes.length === 0) return null;

  let index = boxes.findIndex((b) => clientY < (b.top + b.bottom) / 2);
  if (index === -1) index = boxes.length;
  const prev = boxes[index - 1];
  const next = boxes[index];
  const y = prev && next ? (prev.bottom + next.top) / 2 : next ? next.top - 5 : prev.bottom + 5;
  return { pos: next ? next.pos : prev.end, y };
}

/**
 * 끌던 블록을 이 편집기의 이 높이에 놓는다. 같은 항목 안이면 옮기고, 다른
 * 항목에서 왔으면 여기에 넣고 저쪽에서 지운다.
 *
 * 함께 쓰는 사람에게는 "한 곳에서 지워지고 다른 곳에 생겼다" 로 전해진다. 복사해
 * 넣고 나중에 지우는 것이 아니라서 두 벌이 되지 않는다.
 */
export function dropBlock(target: Editor, clientY: number): boolean {
  const source = dragSource;
  if (!source || source.isDestroyed || target.isDestroyed) return false;
  const sel = source.state.selection;
  // 끄는 사이에 남이 글을 고쳐 고른 것이 풀렸으면 옮기지 않는다. 엉뚱한 것을 지우느니 그만둔다.
  if (!(sel instanceof NodeRangeSelection)) return false;
  const hit = blockDropAt(target, clientY);
  if (!hit) return false;
  const { from, to } = sel;

  if (source === target) {
    const { view, state } = target;
    // 제자리에 놓았다. 바꿀 것이 없다.
    if (hit.pos >= from && hit.pos <= to) return true;
    const content = sel.content().content;
    const tr = state.tr.delete(from, to);
    const at = tr.mapping.map(hit.pos);
    tr.insert(at, content);
    keepCursor(tr, at, 1, content.size);
    view.dispatch(tr);
    view.focus();
    return true;
  }

  /*
     다른 항목으로. 두 편집기는 생김새가 같은 문서 틀을 각자 갖고 있어서, 블록을
     그대로 건네면 "다른 틀의 것" 이라고 받지 않는다. 글로 풀었다가 받는 쪽 틀로
     다시 읽는다.
  */
  let incoming: Slice;
  try {
    incoming = Slice.fromJSON(target.state.schema, sel.content().toJSON());
  } catch {
    return false;
  }
  const { doc } = target.state;
  const only = doc.childCount === 1 ? doc.firstChild : null;
  const tr = target.state.tr;
  let at = hit.pos;
  if (only && only.isTextblock && only.content.size === 0) {
    // 받는 항목이 비어 있으면(빈 문단 하나) 그 빈 줄을 남기지 않고 바꿔 넣는다.
    tr.replaceWith(0, doc.content.size, incoming.content);
    at = 0;
  } else {
    tr.insert(at, incoming.content);
  }
  keepCursor(tr, at, 1, incoming.content.size);
  target.view.dispatch(tr);
  source.view.dispatch(source.state.tr.delete(from, to));
  target.view.focus();
  return true;
}
