import { CheckSquare } from "@phosphor-icons/react/dist/csr/CheckSquare";
import { Code } from "@phosphor-icons/react/dist/csr/Code";
import { CodeBlock } from "@phosphor-icons/react/dist/csr/CodeBlock";
import { ImageSquare } from "@phosphor-icons/react/dist/csr/ImageSquare";
import { LinkSimple } from "@phosphor-icons/react/dist/csr/LinkSimple";
import { ListBullets } from "@phosphor-icons/react/dist/csr/ListBullets";
import { ListNumbers } from "@phosphor-icons/react/dist/csr/ListNumbers";
import { Minus } from "@phosphor-icons/react/dist/csr/Minus";
import { Paperclip } from "@phosphor-icons/react/dist/csr/Paperclip";
import { Quotes } from "@phosphor-icons/react/dist/csr/Quotes";
import { Table } from "@phosphor-icons/react/dist/csr/Table";
import { TextB } from "@phosphor-icons/react/dist/csr/TextB";
import { TextHOne } from "@phosphor-icons/react/dist/csr/TextHOne";
import { TextHThree } from "@phosphor-icons/react/dist/csr/TextHThree";
import { TextHTwo } from "@phosphor-icons/react/dist/csr/TextHTwo";
import { TextItalic } from "@phosphor-icons/react/dist/csr/TextItalic";
import { TextStrikethrough } from "@phosphor-icons/react/dist/csr/TextStrikethrough";
import { isTextSelection, posToDOMRect, type Editor, type Range } from "@tiptap/core";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCursor from "@tiptap/extension-collaboration-cursor";
import { NodeRangeSelection } from "@tiptap/extension-node-range";
import Placeholder from "@tiptap/extension-placeholder";
import { NodeSelection, type Transaction } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import { BubbleMenu, EditorContent, ReactRenderer, useEditor } from "@tiptap/react";
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import tippy, { type Instance } from "tippy.js";
import { ySyncPluginKey } from "y-prosemirror";

import { SlashCommand } from "components/editor/SlashCommand";
import type { DocSession } from "lib/demoday/collab";
import { looksLikeMarkdown, markdownToHtml } from "lib/editor";
import * as S from "styles/demoday/doc";

import { activeEditor, useCoarsePointer } from "./active";
import BlockGrip from "./BlockGrip";
import { BlockMove, blockDrag, blockDropAt, dropBlock } from "./blocks";
import { KeepCellSelection } from "./cellKeep";
import { baseExtensions } from "./extensions";
import { looksLikeMarkdownTable, tidyPastedHtml } from "./paste";
import { TableTail } from "./table";
import TableControls, { TableBarTools, type TableMark } from "./TableControls";
import { UploadPlaceholder, blockInsertPos, placeholderPos, uploadKey } from "./upload";

/**
 * 트래커의 한 항목을 쓰는 편집기.
 *
 * 다섯 항목이 각자 편집기를 갖지만 문서(Y.Doc)는 하나다. 항목마다 조각(field)이
 * 다를 뿐이라, 한 번의 저장으로 다섯 항목이 함께 가고 커서 정보도 하나로 흐른다.
 *
 * 항목을 나눈 이유: 양식이 지워지지 않는다(노션에서는 제목을 통째로 지우는
 * 일이 있었다). 그리고 "도움이 필요한 부분" 만 모아 보거나 지난주 계획과 이번
 * 주 실행을 나란히 놓는 일을 항목 단위로 할 수 있다.
 */

type Item = {
  title: string;
  hint: string;
  keywords: string[];
  Icon: React.ElementType;
  run: (ctx: { editor: Editor; range: Range }) => void;
};

function slashItems(pickFile: (accept: string) => void): Item[] {
  const block =
    (fn: (e: Editor, r: Range) => void) =>
    ({ editor, range }: { editor: Editor; range: Range }) =>
      fn(editor, range);
  return [
    {
      title: "제목 1",
      hint: "#",
      keywords: ["제목", "heading", "h1"],
      Icon: TextHOne,
      run: block((e, r) => e.chain().focus().deleteRange(r).setNode("heading", { level: 1 }).run()),
    },
    {
      title: "제목 2",
      hint: "##",
      keywords: ["제목", "소제목", "heading", "h2"],
      Icon: TextHTwo,
      run: block((e, r) => e.chain().focus().deleteRange(r).setNode("heading", { level: 2 }).run()),
    },
    {
      title: "제목 3",
      hint: "###",
      keywords: ["제목", "소제목", "heading", "h3"],
      Icon: TextHThree,
      run: block((e, r) => e.chain().focus().deleteRange(r).setNode("heading", { level: 3 }).run()),
    },
    {
      title: "글머리 목록",
      hint: "-",
      keywords: ["목록", "리스트", "bullet", "list"],
      Icon: ListBullets,
      run: block((e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run()),
    },
    {
      title: "번호 목록",
      hint: "1.",
      keywords: ["번호", "순서", "number"],
      Icon: ListNumbers,
      run: block((e, r) => e.chain().focus().deleteRange(r).toggleOrderedList().run()),
    },
    {
      title: "체크 목록",
      hint: "[]",
      keywords: ["체크", "할일", "todo", "task"],
      Icon: CheckSquare,
      run: block((e, r) => e.chain().focus().deleteRange(r).toggleTaskList().run()),
    },
    {
      title: "사진",
      hint: "붙여넣기도 됩니다",
      keywords: ["사진", "이미지", "그림", "image", "photo"],
      Icon: ImageSquare,
      run: block((e, r) => {
        e.chain().focus().deleteRange(r).run();
        pickFile("image/*");
      }),
    },
    {
      title: "파일",
      hint: "50MB 까지",
      keywords: ["파일", "첨부", "file", "pdf"],
      Icon: Paperclip,
      run: block((e, r) => {
        e.chain().focus().deleteRange(r).run();
        pickFile("");
      }),
    },
    {
      title: "표",
      hint: "3 × 3",
      keywords: ["표", "테이블", "table", "kpi"],
      Icon: Table,
      run: block((e, r) =>
        e
          .chain()
          .focus()
          .deleteRange(r)
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
      ),
    },
    {
      title: "인용",
      hint: ">",
      keywords: ["인용", "quote"],
      Icon: Quotes,
      run: block((e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run()),
    },
    {
      title: "코드",
      hint: "```",
      keywords: ["코드", "code"],
      Icon: CodeBlock,
      run: block((e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run()),
    },
    {
      title: "구분선",
      hint: "---",
      keywords: ["구분", "선", "divider"],
      Icon: Minus,
      run: block((e, r) => e.chain().focus().deleteRange(r).setHorizontalRule().run()),
    },
  ];
}

/**
 * 화면 아래쪽에서 떠 있는 것들이 가리는 높이.
 *
 * 표 막대를 표 아래에 놓을 때 이만큼은 비워야 한다. 화면 자판이 올라와 있으면
 * 자판과 그 위의 서식 막대(KeyboardBar 가 높이를 --dd-kb 에 적어 둔다), 아니면
 * 제출 막대와 좁은 화면의 아래 탭 바다.
 */
function bottomCover() {
  const kb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dd-kb"));
  if (kb > 0) return kb + 8;
  return window.innerWidth < 840 ? 150 : 96;
}

/**
 * 표 막대가 위아래 어디에 설지 정할 때 쓰는 여백.
 *
 * 막대는 이 항목의 칸(doc) 안에서 자리를 찾는다. 거기에 더해, 화면 위쪽의
 * 내비게이션과 아래쪽의 제출 막대 · 자판에 가리는 자리도 피한다. 그 높이는
 * 그때그때 달라서(화면을 넘기고, 자판이 오르내린다) 라이브러리가 값을 읽는
 * 순간에 다시 잰다.
 */
function tableBarPadding(doc: HTMLElement) {
  return {
    left: 0,
    right: 0,
    get top() {
      const { top } = doc.getBoundingClientRect();
      // 넓은 화면에서는 위쪽 내비게이션이 떠 있다.
      const cover = window.innerWidth < 840 ? 0 : 80;
      return Math.max(top, cover) - Math.max(top, 0);
    },
    get bottom() {
      const { bottom } = doc.getBoundingClientRect();
      const height = window.innerHeight;
      return Math.min(bottom, height) - Math.min(bottom, height - bottomCover());
    },
  };
}

/** 함께 쓰는 사람이 고친 변경인가. 함께 쓰기 플러그인이 달아 둔 표시로 안다. */
const isRemote = (tr: Transaction) =>
  !!(tr.getMeta(ySyncPluginKey) as { isChangeOrigin?: boolean } | undefined)?.isChangeOrigin;

type Props = {
  session: DocSession;
  field: string;
  placeholder: string;
  editable: boolean;
  upload: (file: File) => Promise<{ url: string; name: string; size: number }>;
  ownsFile: (url: string) => boolean;
  onError: (message: string) => void;
};

export default function SectionEditor({
  session,
  field,
  placeholder,
  editable,
  upload,
  ownsFile,
  onError,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const [linking, setLinking] = useState(false);
  /** 파일을 끌고 이 항목 위에 올라와 있는가. 놓을 수 있는 자리임을 보여준다. */
  const [dropping, setDropping] = useState(false);
  /** 이 항목의 바깥 칸. 표 막대가 항목 제목을 덮지 않도록 이 칸 안에서 자리를 잡는다. */
  const [docEl, setDocEl] = useState<HTMLDivElement | null>(null);
  /** 표에서 지우는 단추에 손을 올렸을 때, 사라질 것(줄 · 칸 · 표)을 미리 보여준다. */
  const [mark, setMark] = useState<TableMark>(null);
  /** 끌고 있는 블록이 놓일 자리의 높이(이 항목 기준). 끌지 않을 때는 null. */
  const [dropLine, setDropLine] = useState<number | null>(null);
  useEffect(() => blockDrag.onEnd(() => setDropLine(null)), []);
  // 손가락으로 쓰는 화면에서는 표 손잡이가 더 크다. 표 막대가 그만큼 비켜 선다.
  const coarse = useCoarsePointer();
  const coarseRef = useRef(coarse);
  coarseRef.current = coarse;

  const pickFile = (accept: string) => {
    if (!fileRef.current) return;
    fileRef.current.accept = accept;
    fileRef.current.click();
  };

  /**
   * 파일을 올려 글에 넣는다. 사진은 그림으로, 나머지는 파일 이름을 단 링크로.
   *
   * 올리기 전에 그 자리에 미리보기를 먼저 놓는다. 여러 개를 한꺼번에 넣어도
   * 놓은 순서대로 자리가 잡히고, 올라가는 대로 하나씩 진짜로 바뀐다.
   */
  const insertFiles = async (files: File[], at?: number) => {
    const editor = editorRef.current;
    if (!editor) return;
    // 커서가 있는 줄을 가르지 않고 그 줄 아래(빈 줄이면 위)에 넣는다.
    const pos = blockInsertPos(editor.state, at ?? editor.state.selection.from);

    const jobs = files.map((file) => {
      if (file.size > 50 * 1024 * 1024) {
        onError(`${file.name} 은 50MB 를 넘어 올릴 수 없습니다.`);
        return null;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const isImage = file.type.startsWith("image/");
      const preview = isImage ? URL.createObjectURL(file) : null;
      editor.view.dispatch(
        editor.state.tr.setMeta(uploadKey, { add: { id, pos, name: file.name, preview } }),
      );
      return { id, file, isImage, preview };
    });

    for (const job of jobs) {
      if (!job) continue;
      const done = () => {
        if (job.preview) URL.revokeObjectURL(job.preview);
      };
      try {
        const { url, name } = await upload(job.file);
        const view = editorRef.current?.view;
        if (!view) return done();
        const where = placeholderPos(view.state, job.id);
        // 올리는 사이에 그 줄을 지웠으면 넣지 않는다. 지운 사람의 뜻이 먼저다.
        if (where === null) {
          done();
          continue;
        }
        const { schema } = view.state;
        const node = job.isImage
          ? schema.nodes.image.create({ src: url, alt: name })
          : schema.nodes.paragraph.create(null, [
              schema.text(name, [schema.marks.link.create({ href: url })]),
            ]);
        view.dispatch(
          view.state.tr.insert(where, node).setMeta(uploadKey, { remove: { id: job.id } }),
        );
      } catch {
        const view = editorRef.current?.view;
        view?.dispatch(view.state.tr.setMeta(uploadKey, { remove: { id: job.id } }));
        onError(`${job.file.name} 을 올리지 못했습니다.`);
      }
      done();
    }
  };

  /**
   * 붙여넣은 글에 딸려 온 사진을 우리 저장소로 옮긴다.
   *
   * 남의 서버에 걸린 사진은 그대로 두면 안 된다. 노션에서 복사한 사진 주소는
   * 한 시간쯤 뒤에 끊어져서, 제출할 때는 보이던 사진이 평가할 때는 깨져 있게
   * 된다. 옮겨올 수 있으면 옮기고, 그 서버가 가져가기를 막아 두었으면 사진을
   * 빼고 바로 알린다. 나중에 조용히 깨지는 것보다 지금 아는 편이 낫다.
   */
  const adoptImages = async (srcs: string[]) => {
    const foreign = srcs.filter((src) => !ownsFile(src));
    let lost = 0;

    for (const src of foreign) {
      const positions = () => {
        const hits: number[] = [];
        editorRef.current?.state.doc.descendants((node, pos) => {
          if (node.type.name === "image" && node.attrs.src === src) hits.push(pos);
        });
        return hits;
      };
      if (positions().length === 0) continue;

      let moved: string | null = null;
      try {
        const res = await fetch(src, { credentials: "omit", referrerPolicy: "no-referrer" });
        const blob = res.ok ? await res.blob() : null;
        if (blob && blob.type.startsWith("image/") && blob.size <= 50 * 1024 * 1024) {
          const ext = blob.type.slice(6).split("+")[0] || "png";
          moved = (await upload(new File([blob], `pasted.${ext}`, { type: blob.type }))).url;
        }
      } catch {
        moved = null;
      }

      const view = editorRef.current?.view;
      if (!view) return;
      const tr = view.state.tr;
      // 뒤에서부터 고친다. 앞의 것을 지워도 뒤 자리가 밀리지 않게.
      for (const pos of positions().reverse()) {
        const node = tr.doc.nodeAt(pos);
        if (!node) continue;
        if (moved) tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: moved });
        else {
          tr.delete(pos, pos + node.nodeSize);
          lost += 1;
        }
      }
      if (tr.steps.length > 0) view.dispatch(tr);
    }

    if (lost > 0) {
      onError(`사진 ${lost}장은 옮겨오지 못했습니다. 사진을 따로 복사해 붙여넣어 주세요.`);
    }
  };

  const editor = useEditor(
    {
      editable,
      extensions: [
        ...baseExtensions(),
        Placeholder.configure({ placeholder }),
        UploadPlaceholder,
        // Alt+↑ / Alt+↓ 로 커서가 든 블록을 옮긴다.
        BlockMove,
        // 남이 고친 변경인지는 함께 쓰기 플러그인이 달아 둔 표시로 안다.
        TableTail.configure({ isRemote }),
        // 남이 글을 고쳐도 내가 고른 줄 · 칸은 풀리지 않게 한다.
        KeepCellSelection.configure({ isRemote }),
        Collaboration.configure({ document: session.doc, field }),
        CollaborationCursor.configure({
          provider: { awareness: session.awareness },
          user: session.me,
          render: (user: { id?: string; name: string; color: string }) => {
            const caret = document.createElement("span");
            caret.className = "dd-caret";
            // 얼굴을 눌러 이 사람의 자리로 갈 때 이 표시로 커서를 찾는다(Workspace).
            if (user.id) caret.dataset.peer = user.id;
            caret.style.color = user.color;
            const name = document.createElement("span");
            name.className = "dd-caret-name";
            const text = document.createElement("span");
            text.textContent = user.name;
            name.appendChild(text);
            caret.appendChild(name);
            return caret;
          },
        }),
        SlashCommand.configure({
          suggestion: {
            char: "/",
            startOfLine: true,
            items: ({ query, editor: e }: { query: string; editor: Editor }) => {
              const q = query.trim().toLowerCase();
              // 표 안에 표를 또 넣지 않는다. 칸 안에서는 목록에서 뺀다.
              const all = slashItems(pickFile).filter(
                (i) => i.title !== "표" || !e.isActive("table"),
              );
              return (
                q
                  ? all.filter(
                      (i) =>
                        i.title.toLowerCase().includes(q) ||
                        i.keywords.some((k) => k.toLowerCase().includes(q)),
                    )
                  : all
              ) as never[];
            },
            command: ({ editor: e, range, props }: { editor: Editor; range: Range; props: unknown }) =>
              (props as Item).run({ editor: e, range }),
            render: slashRenderer,
          } as never,
        }),
      ],
      // 자판 위의 서식 막대가 "지금 쓰는 항목" 을 알 수 있게 알린다(active.ts).
      onFocus: ({ editor: e }) =>
        activeEditor.focus({ editor: e, pickImage: () => pickFile("image/*") }),
      onBlur: ({ editor: e }) => activeEditor.blur(e),
      editorProps: {
        attributes: { class: "dd-prose" },
        /*
           입력 규칙(#, **굵게** 같은)은 한 글자씩 칠 때를 전제로 짜여 있다.
           받아쓰기, 자판의 추천 단어, 자동 고침은 여러 글자를 한 번에 넣는데,
           그 덩어리가 규칙에 걸리면 자리 계산이 어긋나 넣은 글이 통째로
           사라졌다. 여러 글자가 한 번에 들어오면 규칙을 건너뛰고 그대로 넣는다.
           한글 조합 중에는 손대지 않는다.
        */
        handleTextInput: (view, _from, _to, text, deflt) => {
          if (view.composing || Array.from(text).length <= 1) return false;
          view.dispatch(deflt());
          return true;
        },
        handlePaste: (_view, event) => {
          const data = event.clipboardData;
          const files = Array.from(data?.files ?? []);
          if (files.length > 0) {
            event.preventDefault();
            void insertFiles(files);
            return true;
          }
          /*
             마크다운을 통째로 붙여넣은 경우에만 손댄다. 웹에서 복사한 것은
             이미 짜임새 있는 HTML 이 함께 오므로 편집기가 더 정확히 읽는다.
          */
          const html = data?.getData("text/html") ?? "";
          const text = data?.getData("text/plain") ?? "";
          if (
            /<(h[1-6]|ul|ol|blockquote|pre|table)\b/i.test(html) ||
            // 표만 붙여넣은 마크다운도 받는다. 줄 머리 표시가 없어 위의 판별에는 안 걸린다.
            (!looksLikeMarkdown(text) && !looksLikeMarkdownTable(text))
          ) {
            // 편집기가 읽게 둔다. 딸려 온 사진은 글이 들어간 다음에 옮긴다.
            const { images } = tidyPastedHtml(html);
            if (images.length > 0) setTimeout(() => void adoptImages(images), 0);
            return false;
          }
          event.preventDefault();
          void markdownToHtml(text).then((parsed) => {
            const tidy = tidyPastedHtml(parsed);
            editorRef.current?.chain().focus().insertContent(tidy.html).run();
            void adoptImages(tidy.images);
          });
          return true;
        },
        transformPastedHTML: (html) => tidyPastedHtml(html).html,
        handleDrop: (view, event) => {
          /*
             손잡이로 끌던 블록은 편집기에 맡기지 않는다. 편집기는 들어갈 수 있는 가장
             가까운 자리에 넣어서, 문단이 목록의 한 줄이나 표의 칸 안으로 들어간다.
             아래 onDrop 이 블록과 블록 사이에 놓는다(blocks.ts).
          */
          if (blockDrag.source()) return true;
          const drag = event as DragEvent;
          const files = Array.from(drag.dataTransfer?.files ?? []);
          if (files.length === 0) return false;
          event.preventDefault();
          setDropping(false);
          // 놓은 자리에 넣는다. 커서가 있던 자리가 아니라 손을 뗀 자리다.
          const at = view.posAtCoords({ left: drag.clientX, top: drag.clientY })?.pos;
          void insertFiles(files, at);
          return true;
        },
      },
    },
    [session, field],
  );

  editorRef.current = editor;

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  // 화면을 떠날 때 "지금 쓰는 항목" 으로 남아 있지 않게 한다.
  useEffect(() => {
    if (!editor) return;
    return () => activeEditor.drop(editor);
  }, [editor]);

  if (!editor) return null;

  /**
   * 표 막대가 붙을 자리. 커서가 든 표에, 위쪽 손잡이와 아래쪽 "+" 띠만큼 넓힌
   * 네모다. 막대가 손잡이를 덮지 않는다.
   */
  const tableRect = () => {
    const { state, view } = editor;
    const { $from } = state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      if ($from.node(depth).type.name !== "table") continue;
      const dom = view.nodeDOM($from.before(depth));
      if (!(dom instanceof HTMLElement)) break;
      const r = dom.getBoundingClientRect();
      const above = (coarseRef.current ? 28 : 18) + 4;
      const below = (coarseRef.current ? 22 : 16) + 5;
      return new DOMRect(r.left, r.top - above, r.width, r.height + above + below);
    }
    return posToDOMRect(view, state.selection.from, state.selection.to);
  };

  const on = (name: string) => editor.isActive(name);
  const tool = (label: string, name: string, run: () => void, icon: React.ReactNode) => (
    <S.BubbleTool
      type="button"
      $on={on(name)}
      aria-label={label}
      aria-pressed={on(name)}
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      {icon}
      <span role="tooltip">{label}</span>
    </S.BubbleTool>
  );

  return (
    <S.Doc
      ref={setDocEl}
      $dropping={dropping}
      data-editing={editable ? "" : undefined}
      onDragEnter={(e) => {
        if (editable && e.dataTransfer.types.includes("Files")) setDropping(true);
      }}
      onDragOver={(e) => {
        if (!editable) return;
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          return;
        }
        // 손잡이로 끄는 블록. 다른 항목에서 끌어온 것도 받는다.
        if (!blockDrag.source()) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        const hit = blockDropAt(editor, e.clientY);
        const top = e.currentTarget.getBoundingClientRect().top;
        setDropLine(hit ? Math.round(hit.y - top) : null);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setDropping(false);
        setDropLine(null);
      }}
      onDrop={(e) => {
        setDropping(false);
        setDropLine(null);
        if (!editable || !blockDrag.source()) return;
        e.preventDefault();
        dropBlock(editor, e.clientY);
      }}
    >
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          void insertFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {editable && (
        <BubbleMenu
          editor={editor}
          /*
             글을 골랐을 때만 뜬다. 표의 칸을 고른 것(줄 · 칸 손잡이, 여러 칸 끌기)과
             블록을 끄는 동안은 뺀다 - 그때는 표 막대가 뜨고, 이 막대는 칸 손잡이를
             가려서 Shift 로 이어 고르는 것을 막는다. 나머지는 라이브러리의 기본
             판단과 같다(커서만 있으면 안 뜨고, 링크 주소를 치는 동안에는 남는다).
          */
          shouldShow={({ editor: e, view, state, from, to, element }) => {
            const sel = state.selection;
            if (sel instanceof CellSelection || sel instanceof NodeRangeSelection) return false;
            // 사진이나 구분선을 통째로 고른 것에는 입힐 서식이 없다.
            if (sel instanceof NodeSelection) return false;
            const inside = element.contains(document.activeElement);
            if (!(view.hasFocus() || inside) || sel.empty || !e.isEditable) return false;
            return !(isTextSelection(sel) && state.doc.textBetween(from, to).length === 0);
          }}
          tippyOptions={{
            duration: 140,
            maxWidth: "none",
            // 기본값(9999)이면 버전 기록 같은 덮는 층 위로 뚫고 올라온다.
            zIndex: 70,
            onHidden: () => setLinking(false),
          }}
        >
          <S.Bubble>
            {linking ? (
              <LinkForm
                initial={editor.getAttributes("link").href ?? ""}
                onSubmit={(url) => {
                  setLinking(false);
                  if (url) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
                  else editor.chain().focus().extendMarkRange("link").unsetLink().run();
                }}
              />
            ) : (
              <>
                {tool("굵게", "bold", () => editor.chain().focus().toggleBold().run(), <TextB size={18} weight="bold" />)}
                {tool("기울임", "italic", () => editor.chain().focus().toggleItalic().run(), <TextItalic size={18} />)}
                {tool("취소선", "strike", () => editor.chain().focus().toggleStrike().run(), <TextStrikethrough size={18} />)}
                {tool("코드", "code", () => editor.chain().focus().toggleCode().run(), <Code size={18} />)}
                {tool("링크", "link", () => setLinking(true), <LinkSimple size={18} />)}
              </>
            )}
          </S.Bubble>
        </BubbleMenu>
      )}

      {/*
        표 막대. 커서가 표 안에 있을 때 표 위에 뜬다. 무엇을 골랐느냐(한 칸, 줄,
        칸, 여러 칸)에 따라 단추가 달라진다 - TableControls 의 TableBarTools.
        글을 골랐을 때는 서식 막대가 뜨므로 이것은 물러난다(칸을 고른 것은 예외).

        표가 항목의 첫 블록이면 위에는 항목 제목이 있다. 제목을 덮지 않도록 이
        항목의 칸(docEl) 안에 자리가 없으면 표 아래로 내려간다. 그래서 칸을 알게
        된 뒤에 세운다. 아래에도 자리가 없으면(표가 화면 맨 아래에 있어 제출 막대나
        자판에 가린다) 위에 그대로 둔다.
      */}
      {editable && docEl && (
        <BubbleMenu
          editor={editor}
          pluginKey="ddTableTools"
          updateDelay={0}
          shouldShow={({ editor: e, state }) =>
            e.isEditable &&
            e.isFocused &&
            e.isActive("table") &&
            (state.selection.empty || state.selection instanceof CellSelection)
          }
          tippyOptions={{
            duration: 140,
            maxWidth: "none",
            placement: "top-end",
            offset: [0, 6],
            // 화면을 덮는 층(버전 기록 80, 사진 120)보다는 아래에 둔다.
            zIndex: 70,
            getReferenceClientRect: tableRect,
            onHidden: () => setMark(null),
            popperOptions: {
              modifiers: [
                {
                  name: "flip",
                  options: {
                    boundary: docEl,
                    fallbackPlacements: ["bottom-end"],
                    padding: tableBarPadding(docEl),
                  },
                },
              ],
            },
          }}
        >
          <S.TableBar role="toolbar" aria-label="표">
            <TableBarTools editor={editor} onMark={setMark} />
          </S.TableBar>
        </BubbleMenu>
      )}

      <EditorContent editor={editor} />

      {/* 표의 줄 · 칸 손잡이와 블록 손잡이. 글 위에 따로 얹는다(문서에는 들어가지 않는다). */}
      {editable && <TableControls editor={editor} mark={mark} />}
      {editable && <BlockGrip editor={editor} />}
      {dropLine !== null && <S.DropLine style={{ top: dropLine }} aria-hidden />}

      {editable && (
        <S.InsertRow>
          <button type="button" onClick={() => pickFile("image/*")}>
            <ImageSquare size={17} />
            사진
          </button>
          <button type="button" onClick={() => pickFile("")}>
            <Paperclip size={17} />
            파일
          </button>
          <button
            type="button"
            onClick={() =>
              editor.isActive("table")
                ? editor.chain().focus().run()
                : editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
            }
          >
            <Table size={17} />
            표
          </button>
          <span>붙여넣거나 끌어다 놓아도 됩니다</span>
        </S.InsertRow>
      )}
    </S.Doc>
  );
}

/** 링크 주소를 묻는 자리. 선택 막대가 그 자리에서 입력 칸으로 바뀐다. */
function LinkForm({ initial, onSubmit }: { initial: string; onSubmit: (url: string) => void }) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <S.LinkField
      onSubmit={(e) => {
        e.preventDefault();
        const v = value.trim();
        // 주소 앞머리를 빼먹는 일이 흔하다. 붙여 준다.
        onSubmit(v && !/^(https?:|mailto:)/i.test(v) ? `https://${v}` : v);
      }}
    >
      <input
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="주소를 넣고 엔터. 비우면 링크를 지웁니다"
        aria-label="링크 주소"
      />
      <button type="submit">확인</button>
    </S.LinkField>
  );
}

/* ─── '/' 목록 ─────────────────────────────────────────────────────────── */

type ListHandle = { onKeyDown: (props: { event: KeyboardEvent }) => boolean };

const SlashList = forwardRef<ListHandle, { items: Item[]; command: (item: Item) => void }>(
  function SlashList({ items, command }, ref) {
    const [picked, setPicked] = useState(0);
    useEffect(() => setPicked(0), [items]);

    /*
       화살표로 옮기면 고른 줄이 보이는 곳까지 목록을 넘긴다. 목록이 화면보다 길어서
       아래쪽 항목(인용, 코드, 표, 구분선)은 가려져 있는데, 넘기지 않으면 고른 줄이
       보이지 않는 채로 내려간다. 마우스로 고를 때는 넘기지 않는다 - 올려둔 줄이
       손 밑에서 움직인다.
    */
    const rows = useRef<(HTMLButtonElement | null)[]>([]);
    const byKey = useRef(false);
    useEffect(() => {
      if (!byKey.current) return;
      byKey.current = false;
      rows.current[picked]?.scrollIntoView({ block: "nearest" });
    }, [picked]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }) => {
        if (items.length === 0) return false;
        if (event.key === "ArrowUp") {
          byKey.current = true;
          setPicked((i) => (i + items.length - 1) % items.length);
          return true;
        }
        if (event.key === "ArrowDown") {
          byKey.current = true;
          setPicked((i) => (i + 1) % items.length);
          return true;
        }
        if (event.key === "Enter") {
          command(items[picked]);
          return true;
        }
        return false;
      },
    }));

    // 화면에는 .dd 밖(body)에 붙는다. 색과 서체 변수를 받으려면 .dd 를 다시 입혀야 한다.
    return (
      <div className="dd" style={{ minHeight: 0, background: "none" }}>
        <S.SlashCard>
          {items.length === 0 ? (
            <S.SlashEmpty>찾는 것이 없습니다</S.SlashEmpty>
          ) : (
            items.map((item, i) => (
              <S.SlashRow
                key={item.title}
                ref={(el: HTMLButtonElement | null) => {
                  rows.current[i] = el;
                }}
                type="button"
                $on={i === picked}
                onMouseEnter={() => setPicked(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => command(item)}
              >
                <item.Icon size={18} />
                <span>{item.title}</span>
                <small>{item.hint}</small>
              </S.SlashRow>
            ))
          )}
        </S.SlashCard>
      </div>
    );
  },
);

function slashRenderer() {
  let component: ReactRenderer<ListHandle> | null = null;
  let popup: Instance | null = null;

  type P = {
    editor: Editor;
    items: Item[];
    command: (item: Item) => void;
    clientRect?: (() => DOMRect | null) | null;
  };

  return {
    onStart: (props: P) => {
      component = new ReactRenderer(SlashList, { props, editor: props.editor });
      if (!props.clientRect) return;
      popup = tippy(document.body, {
        getReferenceClientRect: props.clientRect as () => DOMRect,
        appendTo: () => document.body,
        content: component.element,
        showOnCreate: true,
        interactive: true,
        trigger: "manual",
        placement: "bottom-start",
        maxWidth: "none",
        offset: [0, 8],
      });
    },
    onUpdate: (props: P) => {
      component?.updateProps(props);
      if (props.clientRect && popup) {
        popup.setProps({ getReferenceClientRect: props.clientRect as () => DOMRect });
      }
    },
    onKeyDown: (props: { event: KeyboardEvent }) => {
      if (props.event.key === "Escape") {
        popup?.hide();
        return true;
      }
      return component?.ref?.onKeyDown(props) ?? false;
    },
    onExit: () => {
      popup?.destroy();
      component?.destroy();
      popup = null;
      component = null;
    },
  };
}
