import React, { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import * as A from "styles/activities/shared";
import * as S from "styles/about/components/faq/style";
import { FAQ_GROUPS } from "constants/faq";
import { SEASON_DEMODAY } from "constants/season";
import { useActiveAnchor } from "lib/useActiveAnchor";

/**
 * 자주 묻는 질문. 내용은 constants/faq.ts 에 있다.
 *
 * 질문을 누르면 답이 펼쳐진다. 접혀 있는 답도 HTML 에는 그대로 들어 있어서
 * 검색엔진과 AI 검색은 전부 읽는다. 접는 것은 화면에서의 일일 뿐이다.
 * 왼쪽(좁은 화면에서는 위)의 목차로 묶음 사이를 오간다.
 */

const anchor = (id: string) => `faq-${id}`;
const ANCHORS = FAQ_GROUPS.map((group) => anchor(group.id));
/** 처음 들어왔을 때 열려 있는 질문. 맨 위 하나를 열어 둬서 누르면 펼쳐진다는 것을 보여준다. */
const FIRST = `${anchor(FAQ_GROUPS[0].id)}-0`;

/** 답 안의 [글자](/주소) 를 사이트 안 링크로 바꾼다. */
function Answer({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(\/[^)]*\))/g);

  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\((\/[^)]*)\)$/);
        if (!link) return <React.Fragment key={i}>{part}</React.Fragment>;
        // 데모데이 사이트는 이 앱 밖이라 next/link 가 아닌 a 로 연다.
        if (link[2] === SEASON_DEMODAY.site) {
          return (
            <a key={i} href={link[2]}>
              {link[1]}
            </a>
          );
        }
        return (
          <Link key={i} href={link[2]}>
            {link[1]}
          </Link>
        );
      })}
    </>
  );
}

/**
 * 검색엔진이 질문과 답을 짝으로 읽게 하는 구조화 데이터(schema.org FAQPage).
 * 링크 표기는 걷어내고 글자만 남긴다.
 */
const FAQ_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_GROUPS.flatMap((group) =>
    group.items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: {
        "@type": "Answer",
        text: a.replace(/\[([^\]]+)\]\(\/[^)]*\)/g, "$1"),
      },
    })),
  ),
};

function Index({ active }: { active: string }) {
  const listRef = useRef<HTMLUListElement | null>(null);

  // 가로 목차에서 지금 항목이 화면 밖에 있으면 가운데로 끌어온다.
  useEffect(() => {
    const list = listRef.current;
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const item = list.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!item) return;
    const left =
      item.offsetLeft -
      list.offsetLeft -
      (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <S.Index aria-label="자주 묻는 질문 목차">
      <S.IndexList ref={listRef}>
        <S.IndexGroup>
          <ul>
            {FAQ_GROUPS.map(({ id, title }) => {
              const target = anchor(id);
              const on = active === target;

              return (
                <li key={id}>
                  <S.IndexItem
                    type="button"
                    data-id={target}
                    $active={on}
                    aria-current={on ? "true" : undefined}
                    onClick={() => go(target)}
                  >
                    {title}
                  </S.IndexItem>
                </li>
              );
            })}
          </ul>
        </S.IndexGroup>
      </S.IndexList>
    </S.Index>
  );
}

export default function Faq() {
  const active = useActiveAnchor(ANCHORS);
  // 여러 개를 동시에 펴 둘 수 있다. 하나를 열 때 다른 것이 닫히면 읽던 자리가 밀린다.
  const [open, setOpen] = useState<string[]>([FIRST]);

  const toggle = (id: string) =>
    setOpen((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  return (
    <S.Section className="mount">
      <Head>
        <script
          key="ld-faq"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_LD) }}
        />
      </Head>

      <S.Layout>
        <Index active={active} />

        <S.Content>
          <A.Intro>
            <h2>자주 묻는 질문</h2>
            <p>지원하기 전에 많이 물어보는 것들입니다.</p>
          </A.Intro>

          <S.Groups>
            {FAQ_GROUPS.map(({ id, title, items }) => (
              <S.Group key={id} id={anchor(id)}>
                <S.GroupTitle>{title}</S.GroupTitle>
                <div>
                  {items.map(({ q, a }, i) => {
                    const key = `${anchor(id)}-${i}`;
                    const on = open.includes(key);

                    return (
                      <S.Item key={q}>
                        <h4>
                          <S.Question
                            type="button"
                            id={`${key}-q`}
                            aria-expanded={on}
                            aria-controls={`${key}-a`}
                            onClick={() => toggle(key)}
                          >
                            {q}
                            <S.Sign $open={on} aria-hidden="true" />
                          </S.Question>
                        </h4>
                        <S.Fold
                          $open={on}
                          id={`${key}-a`}
                          role="region"
                          aria-labelledby={`${key}-q`}
                        >
                          <S.Answer $open={on}>
                            <p>
                              <Answer text={a} />
                            </p>
                          </S.Answer>
                        </S.Fold>
                      </S.Item>
                    );
                  })}
                </div>
              </S.Group>
            ))}
          </S.Groups>
        </S.Content>
      </S.Layout>
    </S.Section>
  );
}
