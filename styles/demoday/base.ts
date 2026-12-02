import { createGlobalStyle, css } from "styled-components";

/**
 * 학회원 작업 공간의 바탕.
 *
 * 값의 근거는 docs/demoday/DESIGN.md 에 있다. 여기 숫자를 고치려면 그 문서를
 * 먼저 고친다.
 *
 * 전부 .dd 안에서만 듣는다. 공개 사이트와 같은 앱에 살기 때문에, 밖으로 새면
 * 홈 화면의 글자와 색이 같이 바뀐다.
 */

/** 화면이 넓다고 볼 기준. 이 아래는 줄인 데스크톱이 아니라 따로 설계한 모바일이다. */
export const WIDE = "@media (min-width: 840px)";
export const NARROW = "@media (max-width: 839.98px)";

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
export const EASE_SHEET = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * 애플식 연속 곡선.
 *
 * corner-shape 를 모르는 브라우저에서는 일반 라운드로 남는다. 스퀘어클은 같은
 * 반경이어도 덜 둥글어 보여서 값을 키운다(styles/surface.ts 와 같은 비율).
 */
export const squircle = (radius: number) => css`
  border-radius: ${radius}px;

  @supports (corner-shape: squircle) {
    corner-shape: squircle;
    border-radius: ${Math.round(radius * 1.4)}px;
  }
`;

/** 떠 있는 것에만 쓰는 두 겹 그림자. 다크에서는 면의 밝기가 층을 만든다. */
/**
 * 종이의 결.
 *
 * 면이 한 가지 색으로만 칠해져 있으면 화면이 납작해 보인다(2026-12-02, 대표가 표지와
 * 바닥의 배경을 짚었다). 인쇄물처럼 아주 고운 결을 얹는다. 결은 움직이지 않는다.
 *
 * 그림 파일 없이 SVG 필터 하나로 만든다. 220px 조각을 한 번 그려 깔기 때문에 가볍다.
 */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>" +
    "<filter id='n' x='0' y='0' width='100%' height='100%'>" +
    "<feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/>" +
    "<feColorMatrix type='saturate' values='0'/>" +
    "</filter><rect width='220' height='220' filter='url(#n)'/></svg>",
)}")`;

export const grain = (opacity: number, blend: "multiply" | "normal" | "screen" = "normal") => css`
  background-image: ${GRAIN};
  background-size: 220px 220px;
  opacity: ${opacity};
  mix-blend-mode: ${blend};
`;

export const float = css`
  box-shadow:
    0 2px 6px rgba(0, 0, 0, 0.06),
    0 18px 48px rgba(0, 0, 0, 0.14);
`;

export const poster = css`
  font-family: var(--f-poster);
  font-weight: 800;
`;

export const posterLatin = css`
  font-family: var(--f-poster-latin);
  font-weight: 800;
  font-variation-settings: "wdth" 68;
`;

const dark = css`
  --paper: #0a0a0a;
  --sheet: #171717;
  /* 내비게이션에서 지금 탭을 알리는 면. 유리 위에서 보여야 해서 어두운 쪽은 시트보다 밝다. */
  --nav-pill: #3a3a3a;
  --sunken: #212121;
  --line: #2b2b2b;
  --rule: #ededed;
  --line-strong: #6b6b6b;
  --ink: #ededed;
  --ink-2: #a3a3a3;
  --ink-3: #8a8a8a;
  --accent-ink: #f7941e;
  --stamp: #f0763a;
  --danger: #f26d62;
  --ok: #4cc38a;
  --glass: rgba(34, 34, 34, 0.62);
  --glass-rim: rgba(255, 255, 255, 0.14);
  --glass-solid: #1f1f1f;
  color-scheme: dark;
`;

export const DemodayBase = createGlobalStyle`
  /*
   * 제목용 한글 서체는 한 굵기만 받는다. 한글 서체는 한 벌이 백수십 KB 라
   * 쓰지 않는 굵기까지 받으면 첫 화면이 그만큼 늦는다.
   */
  @font-face {
    font-family: "DD Poster";
    font-weight: 800;
    font-display: swap;
    src: url("https://cdn.jsdelivr.net/gh/projectnoonnu/2408-3@1.0/Paperlogy-8ExtraBold.woff2") format("woff2");
  }

  /* 표지의 로켓이 얼마나 떠 있는가(0 ~ 1). 숫자로 등록해야 사이 값으로 움직인다(hub.ts 의 Rocket). */
  @property --dd-float {
    syntax: "<number>";
    inherits: true;
    initial-value: 0;
  }

  .dd {
    --paper: #f2f2f2;
    --sheet: #ffffff;
    /* 내비게이션에서 지금 탭을 알리는 면. 유리 위에서 보여야 해서 어두운 쪽은 시트보다 밝다. */
    --nav-pill: #ffffff;
    --sunken: #e8e8e8;
    --line: #e3e3e3;
    --rule: #141414;
    --line-strong: #8c8c8c;
    --ink: #141414;
    --ink-2: #5c5c5c;
    --ink-3: #6b6b6b;
    --field: #f7941e;
    --on-field: #111111;
    --accent-ink: #a85400;
    --stamp: #c8501a;
    --danger: #c0362c;
    --ok: #1e7a4c;
    --glass: rgba(255, 255, 255, 0.58);
    --glass-rim: rgba(255, 255, 255, 0.7);
    --glass-solid: #ffffff;

    --f-ui: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont,
      "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif;
    --f-poster: "DD Poster", "Pretendard Variable", Pretendard, sans-serif;
    --f-poster-latin: "Archivo", "DD Poster", "Pretendard Variable", sans-serif;
    /* 허브 표지에서만 쓰는 서체(DESIGN.md 4). 다른 화면으로 가져가지 않는다. */
    --f-cover-latin: "Big Shoulders Display", "Archivo", "DD Poster", sans-serif;
    --f-cover-ko: "Hahmlet", "Pretendard Variable", Pretendard, serif;

    --ease: ${EASE};
    --gutter: clamp(16px, 4.4vw, 64px);

    min-height: 100vh;
    min-height: 100dvh;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--f-ui);
    font-size: 15px;
    line-height: 1.5;
    letter-spacing: -0.012em;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
    color-scheme: light;
  }

  /*
     기본은 기기의 설정을 따른다. 사람이 직접 고른 값은 html 에 붙어 온다
     (data-dd-theme, lib/theme.ts). 밝게를 고른 사람은 기기가 어두워도 밝게,
     어둡게를 고른 사람은 기기가 밝아도 어둡게 본다.
  */
  @media (prefers-color-scheme: dark) {
    :root:not([data-dd-theme="light"]) .dd:not([data-theme="light"]) { ${dark} }
  }
  :root[data-dd-theme="dark"] .dd,
  .dd[data-theme="dark"] { ${dark} }

  /*
   * 공개 사이트의 전역 규칙이 모든 요소에 자간을 직접 준다(* { letter-spacing }).
   * 그러면 큰 제목에 자간을 줘도 안쪽 span 은 다시 전역 값으로 돌아간다.
   * 이 안에서는 물려받게 되돌린다. :where 라 특이도가 0 이어서, 뒤에 오는
   * 컴포넌트 스타일이 언제나 이긴다.
   */
  :where(.dd *) {
    letter-spacing: inherit;
    box-sizing: border-box;
  }

  /* 글을 쓰는 자리는 뺀다. 편집기 전체에 테두리가 서면 쓰는 내내 상자 안에 갇힌다. */
  .dd :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible:not(.ProseMirror) {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
    /* 모서리는 건드리지 않는다. 여기서 6px 로 바꾸면 알약 모양 단추가 초점을 받는 동안 네모로 변한다. */
  }

  /*
     화면이 열릴 때 머리의 글줄(작은 이름표, 제목, 설명, 단추)이 차례로 올라온다.
     :where 라 특이도가 0 이다 - 자기 움직임이 있는 곳(허브 표지)은 그쪽이 이긴다.
  */
  @keyframes dd-rise {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  :where(.dd main header > *) {
    /* backwards: 끝난 뒤에는 붙들지 않는다(motion.ts 머리말). */
    animation: dd-rise 460ms ${EASE} backwards;
  }
  :where(.dd main header > *:nth-child(2)) { animation-delay: 45ms; }
  :where(.dd main header > *:nth-child(3)) { animation-delay: 90ms; }
  :where(.dd main header > *:nth-child(n + 4)) { animation-delay: 135ms; }
  @media (prefers-reduced-motion: reduce) {
    :where(.dd main header > *) { animation: none; }
  }

  .dd ::selection {
    background: rgba(247, 148, 30, 0.34);
  }

  /*
   * 버튼이 둘레의 글자색과 서체를 물려받게 한다. :where 로 특이도를 0 으로 둔다 -
   * 그러지 않으면 이 규칙이 버튼마다 정한 색을 이겨서, 잉크 면 위의 버튼 글자가
   * 검은 바탕에 검은 글자가 된다(버전 목록에서 실제로 그랬다).
   */
  :where(.dd button) {
    font: inherit;
    color: inherit;
  }
`;

/** 작업 공간 화면이 머리에 넣는 서체 주소. */
export const FONT_STYLESHEETS = [
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..100,600..800&display=swap",
];

/** 허브 표지에서만 쓰는 서체. 표지가 그려질 때 붙인다(components/demoday/Cover.tsx). */
export const COVER_FONT_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@900&family=Hahmlet:wght@500;700&display=swap";
