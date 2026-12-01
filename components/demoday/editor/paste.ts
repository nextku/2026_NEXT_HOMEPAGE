/**
 * 붙여넣은 HTML 을 편집기가 읽기 전에 손본다.
 *
 * 두 가지를 한다.
 * - 체크 목록. 마크다운 변환기와 깃허브는 <li><input type="checkbox"> 글</li> 로
 *   내보내는데, 편집기는 data-type 이 붙은 목록만 체크 목록으로 읽는다. 그대로
 *   두면 체크 상자가 떨어져 나가 그냥 글머리 목록이 되었다.
 * - 사진 주소를 모은다. 남의 서버에 걸린 사진은 우리 저장소로 옮겨와야 해서,
 *   어떤 사진이 함께 들어왔는지 알아야 한다.
 *
 * DOMParser 로 읽은 문서는 화면에 붙지 않는다. 스크립트가 돌지 않고 사진도
 * 불러오지 않는다.
 */
export function tidyPastedHtml(html: string): { html: string; images: string[] } {
  if (typeof DOMParser === "undefined") return { html, images: [] };
  const doc = new DOMParser().parseFromString(html, "text/html");

  doc.querySelectorAll("li").forEach((li) => {
    // 헐렁한 목록은 <li><p><input> 글</p></li> 로 온다. 두 모양을 모두 본다.
    const first = li.firstElementChild;
    const box =
      first?.matches('input[type="checkbox"]')
        ? first
        : first?.tagName === "P" && first.firstElementChild?.matches('input[type="checkbox"]')
          ? first.firstElementChild
          : null;
    if (!box) return;

    const after = box.nextSibling;
    if (after?.nodeType === Node.TEXT_NODE) {
      after.textContent = (after.textContent ?? "").replace(/^\s+/, "");
    }
    li.setAttribute("data-type", "taskItem");
    li.setAttribute("data-checked", box.hasAttribute("checked") ? "true" : "false");
    box.remove();
    li.parentElement?.setAttribute("data-type", "taskList");
  });

  // 체크 목록 안에 섞인 보통 항목은 체크하지 않은 항목으로 둔다. 버려지지 않게.
  doc.querySelectorAll('[data-type="taskList"] > li:not([data-type])').forEach((li) => {
    li.setAttribute("data-type", "taskItem");
    li.setAttribute("data-checked", "false");
  });

  const images = Array.from(doc.querySelectorAll("img"))
    .map((img) => img.getAttribute("src") ?? "")
    .filter(Boolean);

  return { html: doc.body.innerHTML, images: Array.from(new Set(images)) };
}

/**
 * 마크다운 표인가.
 *
 * 칸막이(|)가 든 줄 바로 아래에 "---|---" 줄이 오면 표다. 노션이나 메모장에서
 * 표만 복사해 붙여넣으면 제목(#)도 글머리(-)도 없어서, 문서 전체를 보는 판별에는
 * 걸리지 않는다. 표 하나만 붙여넣는 일은 KPI 항목에서 흔하다.
 */
export function looksLikeMarkdownTable(text: string) {
  const lines = text.split(/\r?\n/);
  const rule = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/;
  return lines.some((line, i) => line.includes("|") && rule.test(lines[i + 1] ?? ""));
}
