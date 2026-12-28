/**
 * 방문·스크롤·클릭 기록.
 *
 * 이 사이트는 Supabase 키를 갖지 않는다. 방문자에게는 NEXT 홈페이지와 같은 주소
 * (www.next-ku.com)라, 홈페이지의 /api/demoday/visit 로 보내면 그쪽이 DB 에 적는다.
 * 운영진은 홈페이지 /admin 의 "데모데이 사이트 통계" 에서 본다
 * (저장소 뿌리의 supabase/migrations/0042_demoday_site_events.sql).
 *
 * 누가 했는지는 담지 않는다. session 은 브라우저가 만든 난수이고 사람과 이을 방법이
 * 없다. 홈페이지와 같은 값을 쓴다(같은 주소라 저장소를 함께 본다). 그래서 홈페이지에
 * 로그인한 적이 있는 학회 내부 브라우저는 여기서도 내부 방문으로 표시된다.
 *
 * 기록에 실패해도 화면은 아무 일 없이 굴러가야 한다.
 */

export type TrackName =
  | "page_view"
  | "section_view"
  | "scroll_depth"
  | "stay"
  | "signup_click"
  | "link_click"
  | "nav_click"
  | "ui_click";

type Item = { n: TrackName; p?: string; d?: string };

const ENDPOINT = "/api/demoday/visit";
// 홈페이지 lib/analytics.ts 와 같은 이름이다. 한쪽이 바뀌면 함께 고친다.
const SESSION_KEY = "nextku_sid";
const INTERNAL_KEY = "nextku_internal";

/** 자리와 내용은 짧은 영문 토막만 받는다(DB 가 같은 규칙으로 다시 거른다). */
export function slug(value: string | null | undefined) {
  if (!value) return undefined;
  const s = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return s || undefined;
}

const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
let memoryId = "";

function sessionId() {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = newId();
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    // 저장소를 못 쓰는 브라우저. 이 페이지를 보는 동안만 한 사람으로 묶는다.
    return (memoryId ||= newId());
  }
}

function isInternal() {
  try {
    return localStorage.getItem(INTERNAL_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * 배포된 진짜 주소에서 온 것만 센다. 개발 화면과 배포 주소(vercel.app)는 우리가
 * 확인하려고 여는 것이다(홈페이지 lib/analytics.ts 와 같은 규칙).
 */
function isRealSite() {
  const h = window.location.hostname;
  return h === "www.next-ku.com" || h === "next-ku.com";
}

function device() {
  const w = window.innerWidth;
  return w < 768 ? "mobile" : w < 1024 ? "tablet" : "desktop";
}

/** 들어온 곳과 캠페인. 방문 한 번에 한 번만 읽는다. */
function origin() {
  const q = new URLSearchParams(window.location.search);
  let source = q.get("utm_source");
  if (!source && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      // 같은 사이트(NEXT 홈페이지) 안에서 넘어온 것도 남긴다. 홈에서 왔는지 밖에서 왔는지가 궁금하다.
      source = host === window.location.hostname ? "next-ku.com" : host;
    } catch {
      source = null;
    }
  }
  return {
    src: source || undefined,
    c: q.get("utm_campaign") || q.get("utm_medium") || undefined,
  };
}

let queue: Item[] = [];
let timer = 0;
let from: ReturnType<typeof origin> | null = null;

function payload(extra: { ping?: boolean } = {}) {
  from ??= origin();
  return JSON.stringify({
    s: sessionId(),
    d: device(),
    i: isInternal(),
    ...from,
    e: queue,
    ...extra,
  });
}

/**
 * 모아 둔 기록을 보낸다. 화면을 떠나는 길(leaving)에는 sendBeacon 으로 보낸다.
 * 그때의 fetch 는 끝나기 전에 끊길 수 있다.
 */
export function flush(leaving = false) {
  window.clearTimeout(timer);
  timer = 0;
  if (queue.length === 0) return;
  const body = payload();
  queue = [];
  try {
    if (leaving && navigator.sendBeacon?.(ENDPOINT, body)) return;
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // 기록은 부가 기능이다.
  }
}

/**
 * 기록 한 줄. 스크롤과 구역 진입은 잇달아 생기므로 2초씩 모아 보낸다.
 * now 를 주면 바로 보낸다(신청 버튼처럼 누른 뒤 화면을 떠나는 것).
 */
export function track(name: TrackName, place?: string, detail?: string, now = false) {
  if (typeof window === "undefined") return;
  const item: Item = { n: name, p: slug(place), d: slug(detail) };

  if (!isRealSite()) {
    // 개발 화면에서는 보내지 않고 무엇이 기록될지만 콘솔에 적는다.
    if (process.env.NODE_ENV === "development") console.debug("[track]", item.n, item.p ?? "-", item.d ?? "-");
    return;
  }

  queue.push(item);
  if (now || queue.length >= 20) flush();
  else if (!timer) timer = window.setTimeout(flush, 2000);
}

/** 지금 보고 있다는 신호. 홈페이지 운영진 화면의 "지금" 수에 데모데이 방문자도 잡힌다. */
export function ping() {
  if (typeof window === "undefined" || !isRealSite()) return;
  if (document.visibilityState !== "visible") return;
  try {
    const body = payload({ ping: true });
    queue = [];
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // 기록은 부가 기능이다.
  }
}
