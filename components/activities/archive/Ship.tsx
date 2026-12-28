import React from "react";
import Image from "next/image";
import Link from "next/link";
import * as S from "styles/activities/components/archive/style";
import { SEASON_DEMODAY } from "constants/season";

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h13M12.5 6l6 6-6 6" />
    </svg>
  );
}

/**
 * 이번 기수 데모데이 한 칸. 표지 그림 옆에 확정된 사실과 링크 둘을 둔다.
 *
 * Archive 탭의 맨 끝과 홈이 같은 칸을 쓴다. 내용은 constants/season.ts 의
 * SEASON_DEMODAY 하나라서, 날짜나 장소를 고치면 두 화면이 같이 바뀐다.
 *
 * 첫 링크는 데모데이 공개 사이트로 간다. 그 사이트는 이 앱 밖(demoday/)에서
 * 따로 배포되므로 next/link 가 아니라 <a> 로 연다. next/link 는 이 앱 안의
 * 화면을 찾으려다 실패한 뒤에야 넘어간다.
 */
export default function Ship({
  id,
  sizes = "(max-width: 48rem) 100vw, 620px",
}: {
  /** 목차가 찾아올 자리. Archive 에서만 쓴다. */
  id?: string;
  /** 그림이 놓이는 폭. 화면마다 칸의 폭이 달라서 받는다. */
  sizes?: string;
}) {
  return (
    <S.Ship id={id}>
      <S.ShipArt>
        <Image
          src={SEASON_DEMODAY.art.src}
          alt={SEASON_DEMODAY.art.alt}
          fill
          placeholder="blur"
          sizes={sizes}
        />
      </S.ShipArt>
      <S.ShipCopy>
        <small>{SEASON_DEMODAY.label}</small>
        <strong>{SEASON_DEMODAY.title}</strong>
        <p>{SEASON_DEMODAY.tagline}</p>
        <dl>
          {SEASON_DEMODAY.facts.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <S.ShipLinks>
          <a href={SEASON_DEMODAY.site}>
            <span>데모데이 사이트 보기</span>
            <Arrow />
          </a>
          <Link href="/activities/demoday">
            <span>데모데이 소개 보기</span>
            <Arrow />
          </Link>
        </S.ShipLinks>
      </S.ShipCopy>
    </S.Ship>
  );
}
