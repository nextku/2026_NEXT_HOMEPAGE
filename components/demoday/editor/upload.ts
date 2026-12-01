import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

/**
 * 올리는 동안 글에 놓이는 자리 표시.
 *
 * 사진을 붙여넣으면 올라가는 데 몇 초가 걸린다. 그동안 아무 일도 없어 보이면
 * 한 번 더 붙여넣게 된다. 붙여넣은 자리에 바로 미리보기를 띄우고, 다 올라가면
 * 진짜 사진으로 바꾼다.
 *
 * 자리 표시는 문서에 넣지 않는다(장식으로만 그린다). 문서에 넣으면 함께 쓰는
 * 사람의 화면에 "내 컴퓨터에만 있는 주소" 가 가서 깨진 그림으로 보인다.
 */

export const uploadKey = new PluginKey<DecorationSet>("ddUpload");

type Action =
  | { add: { id: string; pos: number; name: string; preview: string | null } }
  | { remove: { id: string } };

function widget(name: string, preview: string | null) {
  const box = document.createElement("div");
  box.className = "dd-uploading";
  box.contentEditable = "false";
  if (preview) {
    const img = document.createElement("img");
    img.src = preview;
    img.alt = "";
    box.appendChild(img);
  }
  const label = document.createElement("span");
  label.textContent = `${name} 올리는 중`;
  box.appendChild(label);
  const bar = document.createElement("i");
  box.appendChild(bar);
  return box;
}

export const UploadPlaceholder = Extension.create({
  name: "uploadPlaceholder",

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: uploadKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            // 글이 바뀌면 자리 표시도 그만큼 밀려야 한다.
            let next = set.map(tr.mapping, tr.doc);
            const action = tr.getMeta(uploadKey) as Action | undefined;
            if (action && "add" in action) {
              const { id, pos, name, preview } = action.add;
              next = next.add(tr.doc, [
                Decoration.widget(pos, widget(name, preview), { id, side: -1 }),
              ]);
            } else if (action && "remove" in action) {
              next = next.remove(
                next.find(undefined, undefined, (spec) => spec.id === action.remove.id),
              );
            }
            return next;
          },
        },
        props: {
          decorations(state) {
            return uploadKey.getState(state);
          },
        },
      }),
    ];
  },
});

/** 자리 표시가 지금 어디에 있는가. 그 줄을 지웠으면 null. */
export function placeholderPos(state: EditorState, id: string) {
  const found = uploadKey.getState(state)?.find(undefined, undefined, (spec) => spec.id === id);
  return found && found.length ? found[0].from : null;
}

/**
 * 사진·파일이 들어갈 자리.
 *
 * 커서가 있는 줄을 가르지 않는다. 글 한가운데에 커서를 두고 사진을 붙여넣으면
 * 문장이 둘로 쪼개지고, 줄 맨 앞이면 빈 제목이나 빈 문단이 위에 남았다. 그 줄
 * 바로 아래에 넣는다. 빈 줄에서 넣었으면 그 줄 위에 넣어, 빈 줄이 사진 아래에
 * 남아 이어 쓸 자리가 되게 한다.
 */
export function blockInsertPos(state: EditorState, pos: number) {
  const $pos = state.doc.resolve(Math.max(0, Math.min(pos, state.doc.content.size)));
  // 줄과 줄 사이(끌어다 놓은 자리)는 그대로 쓴다.
  if (!$pos.parent.isTextblock) return $pos.pos;
  return $pos.parent.content.size === 0 ? $pos.before() : $pos.after();
}
