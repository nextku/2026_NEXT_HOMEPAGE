import type { JSONContent } from "@tiptap/react";

import { SECTIONS, type ReportContent } from "./types";

/**
 * 문서에서 글자만 꺼낸다. 블록 사이는 띄어 쓴다.
 *
 * 표도 같은 길로 간다. 줄 → 칸 → 문단 순으로 내려가며 칸마다 띄어지므로,
 * 발췌와 글자 수에 표 안의 글이 그대로 들어간다.
 */
export function plainText(node: JSONContent | null | undefined): string {
  if (!node) return "";
  if (typeof node.text === "string") return node.text;
  return (node.content ?? []).map(plainText).join(" ");
}

/**
 * 그 항목에 무엇이든 적었는가. 빈 문단만 있는 것은 적은 것이 아니다.
 * 칸이 모두 빈 표도 적은 것이 아니다 - 표를 넣기만 하고 채우지 않은 것이다.
 */
export function isFilled(node: JSONContent | null | undefined) {
  if (!node) return false;
  if (plainText(node).trim().length > 0) return true;
  // 글자 없이 사진이나 파일만 넣은 경우도 적은 것으로 본다.
  const hasMedia = (n: JSONContent): boolean =>
    n.type === "image" || n.type === "attachment" || (n.content ?? []).some(hasMedia);
  return hasMedia(node);
}

export function filledCount(content: ReportContent) {
  return SECTIONS.filter((s) => isFilled(content[s.key])).length;
}

/** 목록과 메일에 쓰는 발췌와 글자 수. */
export function summarize(content: ReportContent) {
  const text = SECTIONS.map((s) => plainText(content[s.key]))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return { excerpt: text.slice(0, 160), charCount: text.replace(/\s/g, "").length };
}

const HANGUL_COUNT = ["영", "하나", "둘", "셋", "넷", "다섯"];

/** "다섯 항목 중 둘" 처럼 읽히게. 숫자를 나열하면 2/5 가 날짜처럼 보인다. */
export function countWord(n: number) {
  return HANGUL_COUNT[n] ?? String(n);
}
