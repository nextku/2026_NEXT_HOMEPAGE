/**
 * 팀이 넣은 주소를 다루는 곳.
 *
 * 링크와 로고 주소는 사람이 넣는 값이다. 화면의 입력 칸에서만 거르면 안 된다 -
 * 팀원은 화면을 거치지 않고도 자기 팀 줄을 고칠 수 있으므로, 저장할 때 한 번,
 * 그릴 때 한 번 더 본다. javascript: 같은 주소가 링크로 걸리면 누른 사람의
 * 화면에서 스크립트가 돈다.
 */

const WEB = new Set(["http:", "https:"]);

/** 그릴 때: 링크로 걸어도 되는 주소면 정리된 주소를, 아니면 null 을 돌려준다. */
export function safeHref(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return WEB.has(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * 그릴 때: 사진으로 불러와도 되는 주소인가.
 *
 * https 와, 미리보기에서 방금 고른 파일을 가리키는 blob 만 받는다. img 태그는
 * 스크립트를 돌리지 않지만, 받을 주소를 좁혀 두면 따질 것이 줄어든다.
 */
export function safeImage(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "blob:" ? v : null;
  } catch {
    return null;
  }
}

/**
 * 저장할 때: 사람이 넣은 주소를 저장할 모양으로 바꾼다. 받을 수 없으면 null.
 *
 * 앞머리(https://)를 빼먹는 일이 흔해서 그런 것은 붙여 준다. 하지만 http 가
 * 아닌 다른 앞머리(javascript:, data:, mailto:)가 붙어 있으면 받지 않는다.
 */
export function normalizeUrl(raw: string): string | null {
  // 주소 안의 공백과 제어 문자는 브라우저가 지우고 읽는다. "java\tscript:" 로
  // 검사를 피하지 못하게 먼저 지운다.
  // eslint-disable-next-line no-control-regex
  const v = raw.replace(/[\u0000- \u007f]+/g, "");
  if (!v) return null;

  let candidate = v;
  if (!/^https?:\/\//i.test(v)) {
    // 다른 앞머리가 붙었는가. "example.com:8080" 의 포트는 앞머리가 아니다.
    if (v.includes("://") || /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(v)) return null;
    candidate = `https://${v}`;
  }

  try {
    const u = new URL(candidate);
    if (!WEB.has(u.protocol)) return null;
    // "소개" 같은 낱말 하나는 주소가 아니다. 점이 있어야 한다.
    if (!u.hostname.includes(".")) return null;
    return u.href;
  } catch {
    return null;
  }
}

/** 이름을 안 적은 링크에 붙일 이름. 주소의 호스트를 쓴다. */
export function hostOf(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

/** 한글 한 글자도 한 글자로 센다. length 는 이모지와 일부 한자를 둘로 센다. */
export const lengthOf = (s: string) => Array.from(s).length;
