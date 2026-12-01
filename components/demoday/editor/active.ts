import type { Editor } from "@tiptap/core";
import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * 지금 글을 쓰고 있는 항목.
 *
 * 트래커는 항목마다 편집기가 따로 있다(다섯 개). 그런데 자판 위의 서식 막대는
 * 화면에 하나만 떠야 하고, 그 막대는 "지금 커서가 있는 편집기" 에 일을 시켜야
 * 한다. 그래서 어느 편집기가 쥐고 있는지를 한곳에 적어 둔다.
 *
 * 컨텍스트로 내리지 않는 이유: 쓰는 쪽(편집기)과 읽는 쪽(막대, 제출 막대)이
 * 형제 사이라 위에서 내려줄 곳이 마땅치 않고, 커서가 옮겨 갈 때마다 다섯 편집기를
 * 모두 다시 그릴 이유도 없다.
 */
export type Active = {
  editor: Editor;
  /** 그 항목의 파일 고르기를 연다. 사진 단추가 쓴다. */
  pickImage: () => void;
};

let current: Active | null = null;
let timer: number | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((fn) => fn());
const cancel = () => {
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
  }
};

export const activeEditor = {
  get: () => current,

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  focus(next: Active) {
    cancel();
    if (current?.editor === next.editor) return;
    current = next;
    emit();
  },

  /*
     커서를 잃었다고 바로 비우지 않는다. 막대의 단추를 누르는 순간 편집기가 잠깐
     커서를 놓는 브라우저가 있는데, 그때 막대가 사라지면 누른 것이 허공이 된다.
     조금 기다렸다가 정말 떠났을 때만 비운다.
  */
  blur(editor: Editor) {
    if (current?.editor !== editor) return;
    cancel();
    timer = window.setTimeout(() => {
      timer = null;
      if (current?.editor === editor && !editor.isFocused) {
        current = null;
        emit();
      }
    }, 200);
  },

  /** 편집기가 없어질 때. 기다리지 않고 비운다. */
  drop(editor: Editor) {
    if (current?.editor !== editor) return;
    cancel();
    current = null;
    emit();
  },
};

export function useActiveEditor() {
  return useSyncExternalStore(activeEditor.subscribe, activeEditor.get, () => null);
}

/**
 * 손가락으로 쓰는 기기인가.
 *
 * 화면 폭이 아니라 입력 방식을 본다. 좁게 줄인 노트북 창에는 화면 자판이 없고,
 * 넓은 태블릿에는 있다.
 */
export function useCoarsePointer() {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarse(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return coarse;
}

/** 화면 자판으로 쓰는 중인가. 이 동안에는 제출 막대를 내리고 서식 막대를 띄운다. */
export function useTypingOnTouch() {
  const active = useActiveEditor();
  const coarse = useCoarsePointer();
  return !!active && coarse;
}
