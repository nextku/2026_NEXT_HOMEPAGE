import { Extension } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import React, { useCallback, useRef, useState } from "react";

import { isFilled } from "lib/demoday/doc";
import { SECTIONS, type ReportContent } from "lib/demoday/types";
import * as S from "styles/demoday/doc";

import { baseExtensions } from "./extensions";
import Lightbox from "./Lightbox";

/**
 * 트래커를 읽는 화면.
 *
 * 저장된 HTML 을 꽂지 않고, 쓰는 화면과 같은 조각 목록으로 문서를 다시 조립한다.
 * 우리가 아는 태그만 나오므로 누가 무엇을 넣어 두었든 그대로 실리지 않는다.
 */
export default function Reader({ content }: { content: ReportContent }) {
  return (
    <>
      {SECTIONS.map((sec) => (
        <S.Section key={sec.key} aria-labelledby={`sec-${sec.key}`}>
          <S.SectionHead id={`sec-${sec.key}`}>
            <span>{sec.no}</span>
            {sec.title}
          </S.SectionHead>
          <S.Sheet>
            {isFilled(content[sec.key]) ? (
              <Body doc={content[sec.key] as JSONContent} />
            ) : (
              <S.Empty>적지 않았습니다</S.Empty>
            )}
          </S.Sheet>
        </S.Section>
      ))}
    </>
  );
}

/**
 * 읽는 화면의 사진을 단추로 만든다.
 *
 * 누르면 크게 열리는 것을 자판으로도 할 수 있어야 한다. 그려진 img 를 나중에
 * 손으로 고치지 않고, 편집기가 그릴 때부터 단추 구실을 달아 내보내게 한다 -
 * 편집기는 화면을 다시 그릴 때 img 를 새로 만들어서, 나중에 붙인 것은 사라진다.
 * 쓰는 화면에는 넣지 않는다. 거기서 사진은 고르고 지우는 대상이다.
 */
const ZoomableImages = Extension.create({
  name: "zoomableImages",
  addGlobalAttributes() {
    return [
      {
        types: ["image"],
        attributes: {
          zoomable: {
            default: null,
            parseHTML: () => null,
            renderHTML: () => ({ tabindex: "0", role: "button", "aria-label": "사진 크게 보기" }),
          },
        },
      },
    ];
  },
});

function Body({ doc }: { doc: JSONContent }) {
  const editor = useEditor(
    { extensions: [...baseExtensions(), ZoomableImages], content: doc, editable: false },
    [doc],
  );
  const wrap = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const close = useCallback(() => setZoom(null), []);

  if (!editor) return null;

  const open = (target: EventTarget | null) => {
    const img = target instanceof HTMLElement ? target.closest("img") : null;
    const src = img?.getAttribute("src");
    if (!img || !src || !wrap.current?.contains(img)) return false;
    setZoom({ src, alt: img.getAttribute("alt") ?? "" });
    return true;
  };

  return (
    <S.Doc
      $readonly
      ref={wrap}
      onClick={(e) => {
        open(e.target);
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && open(e.target)) e.preventDefault();
      }}
    >
      <EditorContent editor={editor} />
      {zoom && <Lightbox src={zoom.src} alt={zoom.alt} onClose={close} />}
    </S.Doc>
  );
}
