import type { JSONContent } from "@tiptap/react";

/**
 * 두 버전 사이에 무엇이 바뀌었는가.
 *
 * 글을 줄로 펴서 비교한다. 문단 하나, 목록 한 항목이 한 줄이다. 줄이 통째로
 * 생기거나 없어진 것은 줄 단위로, 줄 안에서 고친 것은 글자 단위로 보여준다.
 * 한글은 띄어쓰기 단위로 자르면 "37명" 을 "41명" 으로 고친 것이 어절 전체가
 * 바뀐 것으로 보여서, 글자 단위로 본다.
 *
 * 평가자가 "마감 뒤에 무엇을 고쳤나" 를 한눈에 보려는 것이라 서식(굵게, 링크)의
 * 변화는 보지 않는다. 내용이 바뀌었는지만 본다.
 */

export type Part = { kind: "same" | "add" | "del"; text: string };

export type DiffLine = {
  /** 줄 앞에 붙는 표시. 글머리표, 번호, 체크 상자. */
  marker: string;
  kind: "same" | "add" | "del" | "change";
  parts: Part[];
  /** 사진 줄이면 그 사진의 주소. 화면이 작은 그림으로 보여준다. */
  src?: string;
};

type Flat = { marker: string; text: string; src?: string };

const textOf = (node: JSONContent): string => {
  if (typeof node.text === "string") return node.text;
  if (node.type === "image") return "(사진)";
  if (node.type === "hardBreak") return " ";
  return (node.content ?? []).map(textOf).join("");
};

/** 문서를 줄로 편다. */
export function flatten(doc: JSONContent | null | undefined): Flat[] {
  const out: Flat[] = [];
  const walk = (node: JSONContent, marker: string) => {
    switch (node.type) {
      case "doc":
        (node.content ?? []).forEach((n) => walk(n, ""));
        break;
      case "bulletList":
        (node.content ?? []).forEach((n) => walk(n, "•"));
        break;
      case "orderedList":
        (node.content ?? []).forEach((n, i) => walk(n, `${i + 1}.`));
        break;
      case "taskList":
        (node.content ?? []).forEach((n) => walk(n, n.attrs?.checked ? "☑" : "☐"));
        break;
      case "listItem":
      case "taskItem":
        // 항목 안의 첫 문단이 그 항목의 줄이다. 안에 든 목록은 따로 줄이 된다.
        (node.content ?? []).forEach((n, i) => walk(n, i === 0 ? marker : ""));
        break;
      case "blockquote":
        (node.content ?? []).forEach((n) => walk(n, "“"));
        break;
      case "horizontalRule":
        out.push({ marker: "", text: "―" });
        break;
      case "image":
        /*
           사진은 주소까지 함께 본다. 글자("(사진)")만 대면 마감 뒤에 사진을 다른
           것으로 바꿔 넣어도 바뀐 것이 없다고 나온다.
        */
        out.push({
          marker,
          text: "(사진)",
          src: typeof node.attrs?.src === "string" ? node.attrs.src : undefined,
        });
        break;
      case "table":
        /*
           표는 가로줄 하나가 한 줄이다. 칸 사이는 " | " 로 잇는다. KPI 표에서
           숫자 하나를 고치면 그 줄에서 그 숫자만 표시된다.
        */
        (node.content ?? []).forEach((row) => {
          const cells = (row.content ?? []).map((cell) =>
            (cell.content ?? [])
              .map(textOf)
              .join(" ")
              .replace(/\s+/g, " ")
              .trim(),
          );
          if (cells.some(Boolean)) out.push({ marker: "", text: cells.join(" | ") });
        });
        break;
      case "codeBlock":
        textOf(node)
          .split("\n")
          .forEach((line) => out.push({ marker: "", text: line }));
        break;
      default: {
        const text = textOf(node).trim();
        if (text) out.push({ marker, text });
      }
    }
  };
  if (doc) walk(doc, "");
  return out;
}

/** 가장 긴 공통 부분을 찾아 같은 것 / 없어진 것 / 생긴 것으로 가른다. */
function lcs<T>(a: T[], b: T[], same: (x: T, y: T) => boolean) {
  const n = a.length;
  const m = b.length;
  const table: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] = same(a[i], b[j])
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const ops: { kind: "same" | "del" | "add"; a?: T; b?: T }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (same(a[i], b[j])) {
      ops.push({ kind: "same", a: a[i], b: b[j] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      ops.push({ kind: "del", a: a[i] });
      i += 1;
    } else {
      ops.push({ kind: "add", b: b[j] });
      j += 1;
    }
  }
  while (i < n) ops.push({ kind: "del", a: a[i++] });
  while (j < m) ops.push({ kind: "add", b: b[j++] });
  return ops;
}

/** 줄 안에서 고친 곳을 글자 단위로. 이어진 같은 종류는 한 덩어리로 묶는다. */
function inline(before: string, after: string): Part[] {
  // 아주 긴 줄은 글자 단위 표가 커진다. 그럴 때는 어절 단위로 본다.
  const split = (s: string) =>
    s.length > 600 ? s.split(/(\s+)/).filter(Boolean) : Array.from(s);
  const parts: Part[] = [];
  for (const op of lcs(split(before), split(after), (x, y) => x === y)) {
    const text = (op.kind === "add" ? op.b : op.a) as string;
    const last = parts[parts.length - 1];
    if (last && last.kind === op.kind) last.text += text;
    else parts.push({ kind: op.kind, text });
  }
  return parts;
}

/** 두 줄이 "고친 것" 으로 볼 만큼 닮았는가. 전혀 다른 줄을 글자 단위로 대면 얼룩만 남는다. */
function alike(a: string, b: string) {
  const parts = inline(a, b);
  const kept = parts.filter((p) => p.kind === "same").reduce((n, p) => n + p.text.length, 0);
  return kept / Math.max(a.length, b.length, 1) >= 0.45;
}

export function diffDoc(
  before: JSONContent | null | undefined,
  after: JSONContent | null | undefined,
): DiffLine[] {
  const a = flatten(before);
  const b = flatten(after);
  const ops = lcs(a, b, (x, y) => x.text === y.text && x.marker === y.marker && x.src === y.src);

  const out: DiffLine[] = [];
  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i];
    if (op.kind === "same") {
      out.push({
        marker: op.b!.marker,
        kind: "same",
        parts: [{ kind: "same", text: op.b!.text }],
        src: op.b!.src,
      });
      continue;
    }
    // 없어진 줄 바로 뒤에 생긴 줄이 오고 둘이 닮았으면, 한 줄을 고친 것이다.
    // 사진은 고친 것으로 묶지 않는다. 뺀 사진과 넣은 사진을 따로 보여준다.
    const next = ops[i + 1];
    if (
      op.kind === "del" &&
      next?.kind === "add" &&
      !op.a!.src &&
      !next.b!.src &&
      alike(op.a!.text, next.b!.text)
    ) {
      out.push({ marker: next.b!.marker, kind: "change", parts: inline(op.a!.text, next.b!.text) });
      i += 1;
      continue;
    }
    const line = op.kind === "add" ? op.b! : op.a!;
    out.push({
      marker: line.marker,
      kind: op.kind,
      parts: [{ kind: op.kind, text: line.text }],
      src: line.src,
    });
  }
  return out;
}

/** 더해진 글자 수와 빠진 글자 수. 목록의 "+38 −12" 에 쓴다. */
export function tally(lines: DiffLine[]) {
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    for (const p of line.parts) {
      const n = p.text.replace(/\s/g, "").length;
      if (p.kind === "add") added += n;
      if (p.kind === "del") removed += n;
    }
  }
  return { added, removed };
}
