import React from "react";
import Image from "next/image";
import Link from "next/link";
import * as A from "styles/activities/shared";
import { Startups as StartupsItems } from "constants/startups";

/**
 * 배출한 스타트업.
 *
 * 이전에는 로고를 원본 크기 그대로 늘어놓아 어떤 건 큰 컬러 사각형, 어떤 건
 * 작은 텍스트로 보였다. 같은 크기의 칸을 주고 그 안에서 맞춘다.
 * 문구의 오렌지 강조는 걷고 굵기로 바꾼다.
 *
 * 로고 아래에 이름을 글자로 적는다. 아이콘만 있는 로고는 무엇인지 알 수 없고,
 * 그림 속 글자는 검색엔진과 AI 가 읽지 못한다.
 * 소개의 둘째 문장은 연혁(constants/about.ts)에 있는 사실만 옮긴 것이다.
 */

export default function Achievement() {
  return (
    <A.Section className="mount">
      <A.Intro>
        <h2>NEXT에서 시작된 서비스</h2>
        <p>
          아이디어를 기반으로 모인 팀이 서비스를 직접 실현하고, MVP를 제작하여
          빠른 시장 검증을 통해 다양한 스타트업이 탄생했습니다. 천명과
          바카티오는 시리즈A 투자를, Sume·스페이스점프·테르밋·론프라·대봉유통은
          초기 투자를 받았습니다. 연도별 내용은{" "}
          <Link href="/about/history">연혁</Link>에 있습니다.
        </p>
      </A.Intro>

      <A.LogoGrid>
        {StartupsItems.map(({ name, label, src }) => (
          <A.LogoFigure key={name}>
            <A.LogoCell>
              {/* 바로 아래에 이름이 글자로 있으므로 그림에는 대체 글을 다시 적지 않는다. */}
              <Image
                src={src}
                alt=""
                fill
                sizes="(max-width: 36rem) 45vw, 240px"
                style={{ objectFit: "contain" }}
              />
            </A.LogoCell>
            <figcaption>{label}</figcaption>
          </A.LogoFigure>
        ))}
      </A.LogoGrid>
    </A.Section>
  );
}
