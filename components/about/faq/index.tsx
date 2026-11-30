import React from "react";
import Link from "next/link";
import * as A from "styles/activities/shared";
import * as S from "styles/about/components/faq/style";
import { FAQ_GROUPS } from "constants/faq";

/**
 * 자주 묻는 질문. 내용은 constants/faq.ts 에 있다.
 */

/** 답 안의 [글자](/주소) 를 사이트 안 링크로 바꾼다. */
function Answer({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(\/[^)]*\))/g);

  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\((\/[^)]*)\)$/);
        if (!link) return <React.Fragment key={i}>{part}</React.Fragment>;
        return (
          <Link key={i} href={link[2]}>
            {link[1]}
          </Link>
        );
      })}
    </>
  );
}

export default function Faq() {
  return (
    <A.SectionNarrow className="mount">
      <A.Intro>
        <h2>자주 묻는 질문</h2>
        <p>지원하기 전에 많이 물어보는 것들입니다.</p>
      </A.Intro>

      <S.Groups>
        {FAQ_GROUPS.map(({ title, items }) => (
          <section key={title}>
            <S.GroupTitle>{title}</S.GroupTitle>
            <S.List>
              {items.map(({ q, a }) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>
                    <Answer text={a} />
                  </dd>
                </div>
              ))}
            </S.List>
          </section>
        ))}
      </S.Groups>
    </A.SectionNarrow>
  );
}
