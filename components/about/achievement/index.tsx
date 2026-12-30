import React from "react";
import Image from "next/image";
import Link from "next/link";
import * as A from "styles/activities/shared";
import { Startups as StartupsItems, type Startup } from "constants/startups";
import { useRevealed } from "lib/useRevealed";

/** 로고 하나. 화면에 들어올 때 한 번 오른다. 이미 본 것은 다시 움직이지 않는다. */
function StartupFigure({ item, order }: { item: Startup; order: number }) {
  const { ref, shown } = useRevealed<HTMLElement>();
  const { label, src, fact, article, site } = item;

  return (
    <A.LogoFigureReveal ref={ref} $shown={shown} $order={order}>
      <A.LogoCell>
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width: 36rem) 45vw, 240px"
          style={{ objectFit: "contain" }}
        />
      </A.LogoCell>
      <figcaption>
        <strong>{label}</strong>
        {fact && <span>{fact}</span>}
        {article && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} 기사, ${article.press} ${article.date} (새 창)`}
          >
            <span>
              {article.press} {article.date}
            </span>
          </a>
        )}
        {site && (
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} 사이트 (새 창)`}
          >
            <span>{site.label}</span>
          </a>
        )}
      </figcaption>
    </A.LogoFigureReveal>
  );
}

/**
 * 배출한 회사와 제품.
 *
 * 이전에는 로고를 원본 크기 그대로 늘어놓아 어떤 건 큰 컬러 사각형, 어떤 건
 * 작은 텍스트로 보였다. 같은 크기의 칸을 주고 그 안에서 맞춘다.
 * 문구의 오렌지 강조는 걷고 굵기로 바꾼다.
 *
 * 로고 아래에 이름을 글자로 적는다. 아이콘만 있는 로고는 무엇인지 알 수 없고,
 * 그림 속 글자는 검색엔진과 AI 가 읽지 못한다.
 * 이름 밑의 한 줄과 기사는 constants/startups.ts 에서 온다. 근거가 없는 곳은
 * 이름만 나온다.
 * 소개의 둘째 문장은 연혁(constants/about.ts)에 있는 사실만 옮긴 것이다.
 */
export default function Achievement() {
  return (
    <A.Section className="mount">
      <A.Intro>
        <h2>NEXT에서 시작된 회사와 제품</h2>
        <p>
          NEXT 알럼나이가 창업한 회사와 학회원이 만든 제품입니다. 천명과 바카티오는 시리즈A 투자를, Sume·스페이스점프·테르밋·론프라·대봉유통은
          초기 투자를 받았습니다. 연도별 내용은{" "}
          <Link href="/about/history">연혁</Link>에 있습니다.
        </p>
      </A.Intro>

      <A.LogoGrid>
        {StartupsItems.map((item, i) => (
          <StartupFigure key={item.name} item={item} order={i % 5} />
        ))}
      </A.LogoGrid>
    </A.Section>
  );
}
