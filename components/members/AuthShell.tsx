import React, { useEffect } from "react";

import { DemodayBase, FONT_STYLESHEETS } from "styles/demoday/base";
import * as A from "styles/members/auth";

/**
 * 들어오기 전 화면의 뼈대(로그인 · 가입 · 비밀번호 재설정).
 *
 * 학회원 공간의 서체와 색을 쓰되 내비게이션은 없다. 위에는 공개 사이트의 머리가
 * 그대로 있다 - 이 화면은 공개 메뉴의 MEMBERS 를 누른 누구나 닿는 곳이라, 학회원이
 * 아닌 사람이 돌아 나갈 길이 그 머리에 있다.
 *
 * 화면 모드는 밝게로 고정한다. 이유는 styles/members/auth.ts 에 적었다.
 */
export default function AuthShell({
  intro,
  introKey,
  children,
}: {
  /** 왼쪽(좁은 화면에서는 위)의 제목 덩어리. */
  intro: React.ReactNode;
  /** 화면의 모드. 바뀌면 제목과 칸이 다시 나타난다. */
  introKey: string;
  children: React.ReactNode;
}) {
  // 서체 스타일시트를 머리에 붙인다. 학회원 공간의 뼈대와 같은 방식이다.
  useEffect(() => {
    for (const href of FONT_STYLESHEETS) {
      if (document.querySelector(`link[href="${href}"]`)) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
    }
  }, []);

  return (
    <A.Root className="dd" data-theme="light">
      <DemodayBase />
      <A.Stage>
        {/* key 가 바뀌면 머리의 글줄이 다시 차례로 올라온다(작업 공간 공통 규칙). */}
        <A.Intro key={introKey}>{intro}</A.Intro>
        <A.Panel key={`panel-${introKey}`}>{children}</A.Panel>
      </A.Stage>
    </A.Root>
  );
}
