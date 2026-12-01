import { Extension } from "@tiptap/core";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";

/**
 * 표.
 *
 * 정량 KPI 는 "목표 / 실제 / 달성률" 처럼 나란히 놓아야 읽힌다. 글머리 목록으로
 * 적으면 숫자끼리 줄이 맞지 않는다.
 *
 * - 열 너비 끌기는 켜지 않는다. 끌어서 정한 너비가 문서에 남는데, 노트북에서
 *   맞춘 너비가 휴대폰에서는 화면 밖으로 나간다. 너비는 내용이 정하게 둔다.
 * - 표를 감싸는 칸(tableWrapper)을 함께 그린다. 좁은 화면에서 표만 옆으로
 *   넘기려면 넘치는 것을 가둘 바깥 칸이 있어야 한다. 표 자체에 걸면 표가
 *   화면 폭을 채우지 못한다.
 * - 칸마다 최소 너비를 준다. 열이 많아지면 글자가 한 자씩 세로로 서는 대신
 *   표가 옆으로 넘어간다.
 *
 * 쓰는 화면과 읽는 화면이 같이 쓴다. Yjs 를 끌어오지 않는다(extensions.ts 참고).
 */
export function tableExtensions() {
  return [
    Table.configure({ resizable: false, renderWrapper: true, cellMinWidth: 88 }),
    TableRow,
    TableHeader,
    TableCell,
  ];
}

/**
 * 표가 글의 맨 끝에 오면 그 아래에 빈 줄을 하나 둔다.
 *
 * 표가 마지막이면 표 밖으로 나갈 자리가 없다. 자판에서는 화살표로 빠져나올 수
 * 있지만 휴대폰에는 화살표가 없어서, 표 아래에 글을 이어 쓸 방법이 사라진다.
 *
 * 남이 고친 것에는 반응하지 않는다. 표를 넣은 사람의 화면이 빈 줄까지 함께
 * 보내므로, 받는 쪽에서 또 넣으면 빈 줄이 둘이 된다. 어느 변경이 남의 것인지는
 * 함께 쓰기 플러그인만 안다. 그 판별은 쓰는 쪽(SectionEditor)이 넘겨준다 -
 * 이 파일은 읽는 화면도 불러오므로 Yjs 를 끌어오지 않는다.
 */
export const TableTail = Extension.create<{ isRemote: (tr: Transaction) => boolean }>({
  name: "tableTail",

  addOptions() {
    return { isRemote: () => false };
  },

  addProseMirrorPlugins() {
    const { isRemote } = this.options;
    return [
      new Plugin({
        key: new PluginKey("ddTableTail"),
        appendTransaction(transactions, _old, state) {
          if (!transactions.some((tr) => tr.docChanged)) return null;
          if (transactions.every(isRemote)) return null;
          const last = state.doc.lastChild;
          if (!last || last.type.name !== "table") return null;
          const paragraph = state.schema.nodes.paragraph;
          if (!paragraph) return null;
          return state.tr.insert(state.doc.content.size, paragraph.create());
        },
      }),
    ];
  },
});
