import React from "react";
import Image from "next/image";
import Link from "next/link";
import * as H from "styles/home/style";
import * as S from "styles/home/season";
import {
  SEASON,
  SEASON_LOG,
  SEASON_SPEAKERS,
  formatWhen,
  speakerName,
} from "constants/season";

/**
 * 홈의 'This Season' 섹션.
 *
 * constants/season.ts 의 기록과 연사를 날짜순으로 섞어 한 줄로 흘린다.
 * 자세한 내용은 ACTIVITIES 의 Archive 탭에 있고, 띠 전체가 그 탭으로 가는 링크다.
 */

const ARCHIVE_HREF = "/activities/archive";

/** "9.19 – 9.20" 같은 문자열의 시작일을 정렬용 숫자로 바꾼다. */
function startOf(when: string) {
  const [month, day] = when.split("–")[0].trim().split(".").map(Number);
  return month * 100 + day;
}

const TILES = [
  ...SEASON_LOG.map((entry) => ({
    key: entry.id,
    title: entry.title,
    when: entry.when,
    photo: entry.photos[0],
  })),
  ...SEASON_SPEAKERS.map((speaker) => ({
    key: `speaker-${speaker.no}`,
    title: `${speakerName(speaker)} 강연`,
    when: speaker.when,
    photo: speaker.photos[0],
  })),
].sort((a, b) => startOf(a.when) - startOf(b.when));

function Tiles({ hidden }: { hidden?: boolean }) {
  return (
    <>
      {TILES.map(({ key, title, when, photo }) => (
        <S.Tile key={key} aria-hidden={hidden || undefined}>
          <S.TilePhoto $ratio={photo.src.width / photo.src.height}>
            <Image
              src={photo.src}
              alt={hidden ? "" : photo.alt}
              fill
              placeholder="blur"
              sizes="(max-width: 48rem) 300px, 460px"
            />
          </S.TilePhoto>
          <S.TileCaption>
            {title}
            <small>{formatWhen(when)}</small>
          </S.TileCaption>
        </S.Tile>
      ))}
    </>
  );
}

export default function SeasonStrip() {
  return (
    <S.Wrap>
      <S.Inner>
        <H.TextWrapper data-aos="fade">
          <span>
            <b>This Season</b>
          </span>
          <p>
            {SEASON.term} {SEASON.generation}기 활동입니다.
          </p>
        </H.TextWrapper>
      </S.Inner>

      <Link href={ARCHIVE_HREF} passHref legacyBehavior>
        <S.Marquee aria-label={`${SEASON.generation}기 활동 기록 보기`}>
          {/* 목록을 두 번 그리고 정확히 절반만 이동시켜 이음새를 없앤다. */}
          <S.Track>
            <Tiles />
            <Tiles hidden />
          </S.Track>
        </S.Marquee>
      </Link>

      <S.Inner>
        <S.More>
          <Link href={ARCHIVE_HREF} passHref legacyBehavior>
            <H.MoreBtn as="a">
              <span>{SEASON.generation}기 활동 기록 보기</span>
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
            </H.MoreBtn>
          </Link>
        </S.More>
      </S.Inner>
    </S.Wrap>
  );
}
