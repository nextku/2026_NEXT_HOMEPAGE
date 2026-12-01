import { useCallback, useState } from "react";

import { useDemoday } from "lib/demoday/context";
import type { Deliverable, Submission } from "lib/demoday/types";

/**
 * 제출 파일을 다루는 셈과 동작.
 *
 * 올리기 전에 걸러내는 규칙과 받는 동작을 한곳에 둔다. 팀 화면과 운영진 표가
 * 같은 것을 쓴다.
 */

/** 보관함이 받는 크기. DB 의 demoday-deliverables 설정과 같아야 한다. */
export const MAX_BYTES = 50 * 1024 * 1024;

/** "logo.final.SVG" → "svg". 확장자가 없으면 빈 문자열. */
export function extOf(name: string) {
  const at = name.lastIndexOf(".");
  // 점으로 시작하는 이름(.gitignore)은 확장자가 아니다.
  return at > 0 ? name.slice(at + 1).toLowerCase() : "";
}

/** 184KB · 2.3MB. 소수는 MB 에서만 한 자리. */
export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

/**
 * 받침에 맞춰 "은" 이나 "는" 을 붙인다. 제출물 이름은 운영진이 정하는 값이라
 * 미리 알 수 없다. "팀 로고은(는)" 처럼 적으면 기계가 쓴 문장이 된다.
 */
export function topic(word: string) {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  const hangul = code >= 0xac00 && code <= 0xd7a3;
  // 한글이 아니면(영문, 숫자) 받침을 알 수 없다. 더 흔한 쪽인 "는" 으로 둔다.
  return `${word}${hangul && (code - 0xac00) % 28 !== 0 ? "은" : "는"}`;
}

/** "SVG · PNG · AI · PDF". 받는 형식을 가리지 않으면 빈 문자열. */
export const formatsOf = (d: Pick<Deliverable, "accept">) =>
  d.accept.map((e) => e.toUpperCase()).join(" · ");

/**
 * 올려도 되는 파일인가. 안 되면 이유를 문장으로 돌려준다.
 *
 * 서버에 보내기 전에 여기서 거른다. 50MB 를 다 올린 뒤에 "형식이 틀렸습니다" 를
 * 듣게 하지 않으려는 것이다. 이유는 무엇이 틀렸고 무엇이면 되는지까지 말한다.
 */
export function checkFile(file: File, deliverable: Deliverable): string | null {
  if (file.size === 0) return "내용이 없는 파일입니다(0B). 다른 파일을 골라 주세요.";

  const ext = extOf(file.name);
  const accept = deliverable.accept.map((e) => e.toLowerCase());
  if (accept.length > 0 && !accept.includes(ext)) {
    const got = ext ? `.${ext} 파일은` : "확장자가 없는 파일은";
    return `${got} 받지 않습니다. ${topic(deliverable.title)} ${accept
      .map((e) => e.toUpperCase())
      .join(", ")} 파일로 올려 주세요.`;
  }

  if (file.size > MAX_BYTES) {
    return `파일이 ${fmtSize(file.size)}입니다. 50MB 까지 올릴 수 있습니다.`;
  }
  return null;
}

/**
 * 파일 받기.
 *
 * 보관함이 비공개라 주소를 미리 만들어 둘 수 없다(몇 분 뒤에 끊어진다). 누르는
 * 순간에 주소를 받아 바로 연다. 어느 파일을 받는 중인지, 어느 파일에서
 * 실패했는지를 함께 돌려줘서 그 줄 옆에 표시하게 한다.
 */
export function useDownload() {
  const { store } = useDemoday();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);

  const download = useCallback(
    async (submission: Submission) => {
      setBusy(submission.id);
      setFailed(null);
      try {
        const url = await store.submissionUrl(submission);
        // 새 창을 여는 것이 아니라 링크를 누른 것으로 한다. 팝업 차단에 걸리지 않는다.
        const a = document.createElement("a");
        a.href = url;
        a.download = submission.fileName;
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) {
        setFailed({
          id: submission.id,
          message: e instanceof Error ? e.message : "받을 주소를 만들지 못했습니다.",
        });
      } finally {
        setBusy(null);
      }
    },
    [store],
  );

  return { download, busy, failed };
}

/* ─── 팀 로고 묶음 ────────────────────────────────────────────────────── */

/**
 * 팀 로고는 세 가지로 받는다: 심볼, 워드마크, 조합형(0031).
 *
 * DB 에서는 제출물 세 줄이지만 화면에서는 "팀 로고" 한 묶음이다. key 가 "logo"
 * 이거나 "logo-" 로 시작하는 줄을 묶는다. 0031 을 적용하기 전에는 "logo" 한 줄만
 * 있고, 그때는 묶음에 칸이 하나뿐이다. 어느 쪽에서도 같은 코드가 돈다.
 */
export const isLogo = (d: Pick<Deliverable, "key">) => d.key === "logo" || d.key.startsWith("logo-");

const LOGO_SLOTS: Record<string, { label: string; about: string }> = {
  "logo-symbol": {
    label: "심볼",
    about: "글자 없이 그림만 있는 로고입니다. 명찰과 발표 화면의 팀 표시처럼 작은 자리에 씁니다.",
  },
  "logo-wordmark": {
    label: "워드마크",
    about: "서비스 이름을 글자로만 쓴 로고입니다. 현수막과 안내물처럼 가로로 긴 자리에 씁니다.",
  },
  logo: {
    label: "조합형",
    about: "심볼과 워드마크를 함께 놓은 로고입니다. 부스와 발표 자료 표지에 씁니다.",
  },
};

export type DeliverGroup = { key: string; title: string; items: Deliverable[] };

/** 제출물을 화면에 놓는 묶음으로 바꾼다. 받은 순서(sort_order)를 지킨다. */
export function groupDeliverables(list: Deliverable[]): DeliverGroup[] {
  const groups: DeliverGroup[] = [];
  for (const d of list) {
    const logo = isLogo(d);
    const found = logo ? groups.find((g) => g.key === "logo") : undefined;
    if (found) found.items.push(d);
    else groups.push({ key: logo ? "logo" : d.key, title: logo ? "팀 로고" : d.title, items: [d] });
  }
  return groups;
}

/**
 * 로고 칸의 이름과 한 줄 설명.
 *
 * 설명은 DB 에 적힌 것이 먼저다(운영진이 고칠 수 있다). 묶음에 칸이 하나뿐이면
 * (0031 적용 전) 형태를 가리지 않는 "로고 파일" 로 부른다.
 */
export function slotOf(d: Deliverable, alone: boolean) {
  if (alone) return { label: "로고 파일", about: d.description ?? "" };
  const known = LOGO_SLOTS[d.key];
  return {
    label: known?.label ?? d.title.replace(/^팀 로고\s*·\s*/, ""),
    about: d.description || known?.about || "",
  };
}

/** 화면 안에서 그 묶음으로 가는 닻. 개요의 제출물 줄이 여기로 보낸다. */
export const anchorOf = (group: Pick<DeliverGroup, "key">) => `deliver-${group.key}`;
