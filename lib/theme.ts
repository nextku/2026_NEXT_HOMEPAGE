import { useEffect, useSyncExternalStore } from "react";

/**
 * 화면 모드(밝게 / 어둡게).
 *
 * 기본은 기기의 설정을 따른다. 사람이 직접 고르면 그것을 이 브라우저에 적어 두고
 * 따른다. 고른 값은 html 태그에 붙인다(data-dd-theme) - 작업 공간의 색 변수가
 * 그것을 보고 바뀐다(styles/demoday/base.ts).
 *
 * html 에 붙이는 이유: 화면이 그려지기 전에 정해져야 한다. 페이지가 뜬 뒤에
 * 정하면 어둡게 고른 사람에게 흰 화면이 한 번 번쩍인다. 그래서 문서의 머리에서
 * 한 줄짜리 스크립트(THEME_BOOT)가 먼저 붙이고, 여기의 훅은 그 뒤를 잇는다.
 */
export type ThemeChoice = "system" | "light" | "dark";

const KEY = "dd-theme";
const EVENT = "dd-theme-change";

export function readTheme(): ThemeChoice {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function apply(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === "system") root.removeAttribute("data-dd-theme");
  else root.setAttribute("data-dd-theme", choice);
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === "system") window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, choice);
  } catch {
    // 적어 두지 못해도 이번 화면에서는 바뀐다.
  }
  apply(choice);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  // 다른 탭에서 바꾼 것도 따라간다.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useTheme() {
  const choice = useSyncExternalStore<ThemeChoice>(subscribe, readTheme, () => "system");
  useEffect(() => apply(choice), [choice]);
  return [choice, setTheme] as const;
}

/** 첫 그림 전에 도는 한 줄. pages/_document.tsx 가 머리에 싣는다. */
export const THEME_BOOT =
  'try{var t=localStorage.getItem("dd-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-dd-theme",t)}catch(e){}';
