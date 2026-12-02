import { InputRule } from "@tiptap/core";
import Code from "@tiptap/extension-code";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import StarterKit from "@tiptap/starter-kit";

import { tableExtensions } from "./table";

/**
 * 백틱으로 감싼 글을 코드로 바꾸는 규칙을 다시 쓴다.
 *
 * 라이브러리(2.27)의 규칙은 두 군데가 틀렸다.
 * - 줄 끝을 보지 않는다. 줄 어딘가에 백틱 한 쌍이 글자로 남아 있으면(코드 서식을
 *   백스페이스로 되돌리면 그렇게 된다) 그 뒤로 치는 글자마다 규칙이 다시 걸려,
 *   커서 앞 글자를 지우고 방금 친 글자를 삼켰다.
 * - 백틱 앞 글자가 공백이 아니면 그 글자까지 지운다. "설치(`npm i`)" 의 괄호가
 *   사라졌다.
 *
 * 그래서 닫는 백틱을 방금 쳤을 때만 걸리게 하고, 지울 자리는 여는 백틱 한 글자로
 * 정확히 짚는다.
 */
const CodeMark = Code.extend({
  addInputRules() {
    return [
      new InputRule({
        find: /(^|[^`])`([^`]+)`$/,
        handler: ({ state, range, match }) => {
          const body = match[2];
          const open = range.from + match[1].length;
          const start = open + 1;
          const end = start + body.length;
          const { tr } = state;
          // 닫는 백틱은 보통 아직 글에 없다(지금 치는 글자다). 한글 조합이 끝나며
          // 함께 들어온 경우에만 글에 있고, 그때는 그것도 지운다.
          if (end < range.to) tr.delete(end, range.to);
          tr.delete(open, start);
          tr.addMark(open, open + body.length, this.type.create());
          tr.removeStoredMark(this.type);
        },
      }),
    ];
  },
});

/**
 * 쓰는 화면과 읽는 화면이 함께 쓰는 기본 조각들.
 *
 * 여기 없는 것은 저장되어도 그려지지 않는다. 그래서 한곳에 두고 양쪽이 같은
 * 목록을 가져다 쓴다.
 *
 * Yjs 를 끌어오는 것은 이 파일에 두지 않는다. 읽는 화면은 서버에서도 불러오는데,
 * Yjs 가 서버와 브라우저에 두 벌로 들어오면 깨진다.
 */
export function baseExtensions() {
  return [
    StarterKit.configure({
      // 되돌리기는 Yjs 가 맡는다. 편집기 것을 켜 두면 남이 쓴 글까지 되돌린다.
      history: false,
      /*
         노션처럼 #, ##, ### 을 모두 받는다. 항목 제목(01 이번 주의 실행과 결정)이
         이미 있으므로 화면에서는 셋 다 그보다 작은 소제목으로 그린다.
      */
      heading: { levels: [1, 2, 3] },
      codeBlock: { HTMLAttributes: { spellcheck: "false" } },
      // 아래의 고친 것으로 바꿔 넣는다.
      code: false,
      /*
         파일이나 글을 끌어 놓을 때 놓일 자리에 서는 줄. 1px 은 잘 보이지 않아
         굵게 하고, 이름을 달아 둔다 - 블록을 끄는 동안에는 놓일 자리를 따로
         그리므로(blocks.ts) 그때 이 줄을 숨기는 데 쓴다.
      */
      dropcursor: { width: 2, class: "dd-dropcursor" },
    }),
    CodeMark,
    Link.configure({
      openOnClick: false,
      autolink: true,
      // javascript: 같은 주소를 막는다. 링크는 사람이 붙여넣는 값이다.
      protocols: ["http", "https", "mailto"],
      HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
    }),
    Image.configure({ inline: false, allowBase64: false }),
    TaskList,
    TaskItem.configure({
      nested: true,
      // 체크 상자를 읽어 주는 말. 기본값은 영어다.
      a11y: { checkboxLabel: (node) => `할 일: ${node.textContent.trim() || "빈 항목"}` },
    }),
    ...tableExtensions(),
  ];
}
