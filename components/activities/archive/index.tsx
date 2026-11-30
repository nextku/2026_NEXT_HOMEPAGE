import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import * as A from "styles/activities/shared";
import * as S from "styles/activities/components/archive/style";
import CountUp from "components/ui/CountUp";
import PhotoViewer, { type ViewerPhoto } from "components/ui/PhotoViewer";
import Speakers from "components/activities/archive/Speakers";
import { useRevealed } from "lib/useRevealed";
import {
  SEASON,
  SEASON_DEMODAY,
  PAST_SPEAKERS,
  groupByMonth,
  formatWhen,
  honorific,
  type SeasonEntry,
  type SeasonLogo,
} from "constants/season";

/**
 * Archive 탭 — 이번 기수 활동 기록과 연사 강연.
 *
 * 내용은 전부 constants/season.ts 에 있다. 이 파일은 배치만 맡는다.
 * 기수가 바뀌어도 여기를 고칠 일은 없어야 한다.
 */

const MONTHS = groupByMonth();
/** 데모데이를 준비하는 기간. 목차와 본문의 달 표시에 같이 쓴다. */
const DEMODAY_PERIOD = "12월 - 1월";

/**
 * 목차. 달별 기록 뒤에 데모데이 준비 기간과 연사가 온다. id 는 화면의 `archive-{id}` 와 짝이다.
 * 데모데이 묶음은 '지금' 대신 기간으로 적는다. 다른 묶음이 전부 달 이름이라 같은 문법으로 맞춘다.
 */
const INDEX: { group: string; items: { id: string; label: string }[] }[] = [
  ...MONTHS.map(({ month, entries }) => ({
    group: month,
    items: entries.map((e) => ({ id: e.id, label: e.short ?? e.title })),
  })),
  {
    group: DEMODAY_PERIOD,
    items: [{ id: "now", label: "데모데이 출항(Ship)" }],
  },
  {
    group: "연사",
    items: [
      { id: "speakers", label: `${SEASON.generation}기 연사` },
      { id: "past", label: "이전 기수" },
    ],
  },
];
const INDEX_IDS = INDEX.flatMap((g) => g.items.map((i) => i.id));
const anchor = (id: string) => `archive-${id}`;

/**
 * 지금 읽고 있는 항목.
 *
 * 화면 위에서 38% 지점에 선을 긋고, 그 선을 지나간 마지막 항목을 고른다.
 * IntersectionObserver 로 하면 긴 항목과 짧은 항목이 섞였을 때 둘이 동시에
 * 잡히거나 아무것도 안 잡히는 구간이 생긴다. 항목이 아홉 개뿐이라 직접 잰다.
 */
function useActiveSection() {
  const [active, setActive] = useState(INDEX_IDS[0]);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerHeight * 0.38;
      let current = INDEX_IDS[0];
      INDEX_IDS.forEach((id) => {
        const el = document.getElementById(anchor(id));
        if (el && el.getBoundingClientRect().top <= line) current = id;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return active;
}

function Index() {
  const active = useActiveSection();
  const listRef = useRef<HTMLUListElement | null>(null);

  // 가로 목차에서 지금 항목이 화면 밖에 있으면 가운데로 끌어온다.
  // scrollIntoView 를 쓰면 진행 중인 페이지 스크롤이 끊기므로 목차만 직접 민다.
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
    const el = document.getElementById(anchor(id));
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <S.Index aria-label="Archive 목차">
      <S.IndexList ref={listRef}>
        {INDEX.map(({ group, items }) => (
          <S.IndexGroup key={group}>
            <span>{group}</span>
            <ul>
              {items.map(({ id, label }) => (
                <li key={id}>
                  <S.IndexItem
                    type="button"
                    data-id={id}
                    $active={active === id}
                    aria-current={active === id ? "true" : undefined}
                    onClick={() => go(id)}
                  >
                    {label}
                  </S.IndexItem>
                </li>
              ))}
            </ul>
          </S.IndexGroup>
        ))}
      </S.IndexList>
    </S.Index>
  );
}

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
 * 로고 높이(em).
 *
 * 높이를 똑같이 맞추면 가로로 긴 글자 로고는 커 보이고 정사각형에 가까운
 * 마크는 작아 보인다. 넓이가 비슷해지도록 비율의 제곱근으로 보정한다.
 */
function logoHeight({ w, h }: SeasonLogo) {
  return Math.min(4.2, Math.max(1.4, 2.3 * Math.sqrt(4 / (w / h))));
}

function Logos({
  partners,
}: {
  partners: NonNullable<SeasonEntry["partners"]>;
}) {
  return (
    <S.Partners>
      {partners.map(({ label, logos }) => (
        <div key={label}>
          <small>{label}</small>
          <ul>
            {logos.map((logo) => (
              <li key={logo.src}>
                {/* 작은 PNG 스무 개라 next/image 의 최적화 요청이 오히려 더 든다. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo.src}
                  alt={logo.alt}
                  width={logo.w}
                  height={logo.h}
                  loading="lazy"
                  decoding="async"
                  style={{ height: `${logoHeight(logo)}em` }}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </S.Partners>
  );
}

/** 사진을 눌렀을 때 뷰어에 넘기는 것 */
type Viewing = {
  title: string;
  meta: string;
  photos: ViewerPhoto[];
  start: number;
};

function Entry({
  entry,
  eager,
  onOpen,
}: {
  entry: SeasonEntry;
  eager: boolean;
  onOpen: (viewing: Viewing) => void;
}) {
  const { ref, shown } = useRevealed<HTMLElement>();

  return (
    <S.Entry ref={ref} id={anchor(entry.id)} $shown={shown}>
      <S.Copy>
        <S.Slashes viewBox="0 0 26 12" aria-hidden="true">
          <path d="M4 0h5L5 12H0zM12.5 0h5l-4 12h-5zM21 0h5l-4 12h-5z" />
        </S.Slashes>
        <S.Title>{entry.title}</S.Title>
        <S.Meta>
          <time>{formatWhen(entry.when)}</time>
          {entry.where && <span>{entry.where}</span>}
        </S.Meta>
        <S.Body>{entry.body}</S.Body>
        {entry.figure && (
          <S.Figure>
            <strong>
              <CountUp value={entry.figure.value} />
            </strong>
            <span>{entry.figure.label}</span>
          </S.Figure>
        )}
      </S.Copy>

      {/* 사진을 누르면 뷰어에서 크게 넘겨 본다. */}
      <S.Shots role="group" aria-label={`${entry.title} 사진`}>
        {entry.photos.map((photo, i) => (
          <S.Shot
            key={photo.alt}
            type="button"
            $lead={i === 0}
            aria-label={`${photo.alt} 크게 보기`}
            onClick={() =>
              onOpen({
                title: entry.title,
                meta: [formatWhen(entry.when), entry.where]
                  .filter(Boolean)
                  .join(" · "),
                photos: entry.photos,
                start: i,
              })
            }
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              placeholder="blur"
              sizes={
                i === 0
                  ? "(max-width: 48rem) 82vw, (max-width: 72rem) 60vw, 480px"
                  : "(max-width: 48rem) 82vw, (max-width: 72rem) 30vw, 230px"
              }
              /* 맨 위 항목의 대표 사진만 먼저 받는다. 열여덟 장을 한꺼번에 받으면 무겁다. */
              priority={eager && i === 0}
            />
          </S.Shot>
        ))}
      </S.Shots>

      {entry.partners && <Logos partners={entry.partners} />}
    </S.Entry>
  );
}

export default function Archive() {
  const [viewing, setViewing] = useState<Viewing | null>(null);

  return (
    <S.Section className="mount">
      <A.Intro>
        <h2>{SEASON.generation}기 활동 기록</h2>
        <p>
          {SEASON.term} 활동을 날짜순으로 모았습니다. 사진은{" "}
          <a href={SEASON.instagram} target="_blank" rel="noopener noreferrer">
            인스타그램
          </a>
          에 더 있습니다.
        </p>
      </A.Intro>

      <S.Layout>
        <Index />

        <S.Content>
          <S.Months>
            {MONTHS.map(({ month, entries }, m) => (
              <S.Month key={month} aria-label={month}>
                <S.MonthLabel>{month}</S.MonthLabel>
                <S.Entries>
                  {entries.map((entry, i) => (
                    <Entry
                      key={entry.id}
                      entry={entry}
                      eager={m === 0 && i === 0}
                      onOpen={setViewing}
                    />
                  ))}
                </S.Entries>
              </S.Month>
            ))}

            <S.Month aria-label={DEMODAY_PERIOD}>
              <S.MonthLabel>{DEMODAY_PERIOD}</S.MonthLabel>
              <S.Ship id={anchor("now")}>
                <S.ShipArt>
                  <Image
                    src={SEASON_DEMODAY.art.src}
                    alt={SEASON_DEMODAY.art.alt}
                    fill
                    placeholder="blur"
                    sizes="(max-width: 48rem) 100vw, 620px"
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
                  <Link href="/activities/demoday">
                    <span>데모데이 소개 보기</span>
                    <Arrow />
                  </Link>
                </S.ShipCopy>
              </S.Ship>
            </S.Month>
          </S.Months>

          <S.SpeakersIntro id={anchor("speakers")}>
            <h2>연사 강연</h2>
            <p>
              창업가, VC, 현업자를 초청해 강연을 듣습니다. 질문은 미리 받아
              전달하고 강연 뒤에 Q&amp;A를 합니다.
            </p>
          </S.SpeakersIntro>

          <S.Cohort>
            {SEASON.generation}기<small>{SEASON.term}</small>
          </S.Cohort>
          <Speakers paused={viewing !== null} onOpen={setViewing} />

          <S.Past id={anchor("past")}>
            {PAST_SPEAKERS.map(({ generation, period, people }) => {
              const withPhotos = people.every((p) => p.photo);

              return (
                <S.PastRow key={generation}>
                  <S.Cohort>
                    {generation}기<small>{period}</small>
                  </S.Cohort>

                  {withPhotos ? (
                    <S.Portraits>
                      {people.map((p) => (
                        <li key={`${p.org}-${p.name}`}>
                          <S.Portrait>
                            <Image
                              src={p.photo!}
                              alt={`${p.org} ${p.name} ${p.role ?? ""}`.trim()}
                              fill
                              sizes="140px"
                            />
                          </S.Portrait>
                          <S.Person>
                            <em>{p.org}</em>
                            {p.name} {honorific(p.role)}
                          </S.Person>
                        </li>
                      ))}
                    </S.Portraits>
                  ) : (
                    <S.Names>
                      {people.map((p) => (
                        <li key={`${p.org}-${p.name}`}>
                          <S.Person>
                            <em>{p.org}</em>
                            {p.name} {honorific(p.role)}
                          </S.Person>
                        </li>
                      ))}
                    </S.Names>
                  )}
                </S.PastRow>
              );
            })}
          </S.Past>

          <S.Footnote>소속과 직함은 강연 당시 기준입니다.</S.Footnote>
        </S.Content>
      </S.Layout>

      {viewing && (
        <PhotoViewer
          {...viewing}
          link={{ href: SEASON.instagram, label: "인스타그램에서 더 보기" }}
          onClose={() => setViewing(null)}
        />
      )}
    </S.Section>
  );
}
