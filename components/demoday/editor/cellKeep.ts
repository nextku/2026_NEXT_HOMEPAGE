import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import { CellSelection, TableMap } from "@tiptap/pm/tables";

/**
 * 함께 쓰는 사람이 글을 고쳐도 내가 고른 줄 · 칸을 그대로 둔다.
 *
 * 남의 변경이 들어오면 함께 쓰기 플러그인은 문서를 통째로 다시 깔고, 고른 것을
 * "글 고르기" 로만 되살린다. 표의 칸을 고른 것(줄 · 칸 손잡이, 여러 칸 끌기)은
 * 그 과정에서 한 칸 안의 커서로 쪼그라든다. 칸을 두 개 골라 "칸 2개 삭제" 를
 * 누르려는 참에 옆 사람이 다른 문단에 글자 하나를 치면 고른 것이 풀리고, 막대의
 * 단추가 "이 칸 삭제" 로 바뀐다.
 *
 * 그래서 남의 변경이 지나간 직후에 같은 모양으로 다시 고른다. 다만 그 변경이 이
 * 표의 줄 수나 칸 수를 바꿨으면 되살리지 않는다 - 번호가 밀려 다른 줄 · 칸을
 * 고르게 되고, 그대로 지우기를 누르면 엉뚱한 것이 사라진다. 그때는 다시 고르게 둔다.
 *
 * 남의 변경인지는 밖에서 알려준다(table.ts 의 TableTail 과 같은 까닭이다).
 */
export const KeepCellSelection = Extension.create<{ isRemote: (tr: Transaction) => boolean }>({
  name: "keepCellSelection",

  addOptions() {
    return { isRemote: () => false };
  },

  addProseMirrorPlugins() {
    const { isRemote } = this.options;
    return [
      new Plugin({
        key: new PluginKey("ddKeepCellSelection"),
        appendTransaction(transactions, oldState, newState) {
          if (!transactions.some(isRemote)) return null;
          const before = oldState.selection;
          if (!(before instanceof CellSelection)) return null;
          if (newState.selection instanceof CellSelection) return null;

          // 고르고 있던 모양: 표의 크기, 고르기 시작한 칸과 끝낸 칸이 몇째 줄 몇째 칸인가.
          const oldTable = before.$anchorCell.node(-1);
          const oldStart = before.$anchorCell.start(-1);
          const oldMap = TableMap.get(oldTable);
          const anchor = oldMap.findCell(before.$anchorCell.pos - oldStart);
          const head = oldMap.findCell(before.$headCell.pos - oldStart);

          /*
             함께 쓰기 플러그인은 커서를 "끝낸 칸" 안에 되살려 놓는다. 그 칸을 찾아
             같은 표의 같은 자리인지 확인한다.
          */
          const { $from } = newState.selection;
          let depth = $from.depth;
          for (; depth > 1; depth -= 1) {
            const role = $from.node(depth).type.spec.tableRole;
            if (role === "cell" || role === "header_cell") break;
          }
          if (depth <= 1) return null;
          const table = $from.node(depth - 2);
          if (table.type.spec.tableRole !== "table") return null;
          const start = $from.start(depth - 2);
          const map = TableMap.get(table);
          const here = map.findCell($from.before(depth) - start);
          if (map.width !== oldMap.width || map.height !== oldMap.height) return null;
          if (here.top !== head.top || here.left !== head.left) return null;

          const at = (row: number, col: number) =>
            newState.doc.resolve(start + map.map[row * map.width + col]);
          const col = before.isColSelection();
          const row = before.isRowSelection();
          try {
            const a = at(anchor.top, anchor.left);
            const h = at(head.top, head.left);
            const next =
              col && !row
                ? CellSelection.colSelection(a, h)
                : row && !col
                  ? CellSelection.rowSelection(a, h)
                  : new CellSelection(a, h);
            return newState.tr.setSelection(next);
          } catch {
            return null;
          }
        },
      }),
    ];
  },
});
