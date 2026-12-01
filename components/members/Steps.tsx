import { Check } from "@phosphor-icons/react/dist/csr/Check";
import React from "react";

import * as U from "styles/members/ui";

/**
 * 가입에서 게시판까지의 걸음.
 *
 * 로그인 화면(가입, 메일 확인)과 승인 전 화면(신청서, 대기, 거절)이 같은 줄을
 * 보여준다. 화면이 바뀌어도 같은 길 위에 있다는 것이 보여야, 지금 무엇을 했고
 * 무엇이 남았는지를 다시 설명하지 않아도 된다.
 */
export const JOIN_STEPS = ["계정 만들기", "학회원 확인", "운영진 승인"] as const;

export default function Steps({ at }: { at: 0 | 1 | 2 }) {
  return (
    <U.Steps aria-label="가입 순서">
      {JOIN_STEPS.map((label, i) => {
        const state = i < at ? "done" : i === at ? "now" : "next";
        return (
          <U.Step key={label} $state={state} aria-current={state === "now" ? "step" : undefined}>
            {state === "done" ? <Check size={13} weight="bold" aria-hidden /> : <i>{i + 1}</i>}
            {label}
            {state === "done" && <span style={{ position: "absolute", left: -9999 }}> 완료</span>}
          </U.Step>
        );
      })}
    </U.Steps>
  );
}
