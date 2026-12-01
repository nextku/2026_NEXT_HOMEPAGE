import React, { useEffect, useState } from "react";

import * as S from "styles/demoday/people";

/**
 * 사람의 얼굴 자리.
 *
 * 구글로 로그인한 사람은 프로필 사진이 있고, 메일로 가입한 사람은 없다. 없거나
 * 못 불러오면 이름 첫 글자를 그 사람의 색 위에 둔다. 같은 사람은 어디서나 같은
 * 색이다(함께 쓰는 사람 표시와 같은 여덟 색, 주황은 없다).
 *
 * 색을 여기서 다시 적는 이유: lib/demoday/collab.ts 의 colorOf 는 Yjs 를 끌고
 * 온다. 프로필 화면은 편집기가 없는 화면이라 그 덩어리를 받게 할 수 없다.
 * 두 곳의 목록과 셈은 같아야 한다.
 */
const COLORS = ["#2F6BFF", "#7A4DFF", "#D6338A", "#0E9F6E", "#0B91A8", "#E0453A", "#5E7F1C", "#55606E"];

export function faceColor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

type Props = {
  id: string;
  name: string;
  src?: string | null;
  size?: number;
};

export default function Face({ id, name, src, size = 52 }: Props) {
  // 사진 주소는 사람의 계정에서 온 값이다. https 가 아니면 쓰지 않는다.
  const safe = typeof src === "string" && /^https:\/\//i.test(src) ? src : null;
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [safe]);

  const initial = Array.from(name.trim())[0] ?? "?";

  return (
    <S.Face $size={size} $color={faceColor(id)} aria-hidden>
      {safe && !broken ? (
        // 구글 사진 서버는 어디서 불렀는지를 보고 거절하는 일이 있다. 알리지 않고 부른다.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={safe} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        initial
      )}
    </S.Face>
  );
}
