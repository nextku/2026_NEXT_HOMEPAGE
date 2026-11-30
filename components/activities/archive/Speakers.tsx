import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as S from "styles/activities/components/archive/style";
import {
  SEASON_SPEAKERS,
  formatWhen,
  speakerName,
  type SeasonLogo,
  type SeasonPhoto,
} from "constants/season";

/**
 * 이번 기수 연사 — 큰 무대 하나와 목록.
 *
 * 처음에는 첫 번째 연사만 크게 두고 나머지를 작게 쌓았다. 그러면 한 분만
 * 주인공이 되고 나머지는 딸린 목록이 된다. 무대를 하나 두고 다섯 분이 차례로
 * 올라오게 한다. 목록의 줄은 지금 누구 차례인지와 다음까지 남은 시간을 보여주고,
 * 누르면 그 연사를 바로 올린다.
 *
 * 자동으로 넘어가는 것은 보는 사람이 손대기 전까지만이다. 목록에서 한 번 고르면
 * 그 뒤로는 멈춘다. 읽고 있는데 바뀌면 안 되므로 커서를 올리거나 초점이 들어와
 * 있을 때, 화면 밖에 있을 때, 뷰어가 열려 있을 때도 멈춘다.
 *
 * 넘어가는 시점은 타이머가 아니라 목록 줄의 진행선 애니메이션이 끝나는 순간이다.
 * 선이 다 찼을 때 넘어가므로 눈에 보이는 것과 실제가 어긋나지 않고, 멈춤도
 * 애니메이션을 멈추는 것 하나로 끝난다.
 */

/** 한 사람이 무대에 머무는 시간(ms) */
const DWELL = 5600;

type Viewing = {
  title: string;
  meta: string;
  photos: SeasonPhoto[];
  start: number;
};

function Mark({ logo }: { logo?: SeasonLogo }) {
  if (!logo) return null;
  return (
    /* 바로 옆에 회사 이름이 글자로 있으므로 마크는 장식이다. */
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={logo.src}
      alt=""
      width={logo.w}
      height={logo.h}
      loading="lazy"
      decoding="async"
    />
  );
}

export default function Speakers({
  paused,
  onOpen,
}: {
  /** 바깥 사정으로 멈춰야 할 때(뷰어가 열려 있을 때) */
  paused: boolean;
  onOpen: (viewing: Viewing) => void;
}) {
  const speakers = SEASON_SPEAKERS;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  /** 방금 내려간 사람. 새 사진이 덮는 동안 아래에 깔려 있다. */
  const [under, setUnder] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);

  // 화면에 보일 때만 돈다.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 움직임을 줄이도록 설정한 사람에게는 자동으로 넘기지 않는다.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAuto(false);
    }
  }, []);

  const show = (to: number) => {
    if (to === active) return;
    setUnder(active);
    setActive(to);
  };

  const current = speakers[active];
  const who = speakerName(current);
  const running = auto && inView && !held && !paused;

  return (
    <S.Showcase
      ref={rootRef}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setHeld(false);
        }
      }}
    >
      <div>
        <S.Stage
          type="button"
          aria-label={`${who} 강연 사진 ${current.photos.length}장 보기`}
          onClick={() =>
            onOpen({
              title: `${who} 강연`,
              meta: formatWhen(current.when),
              photos: current.photos,
              start: 0,
            })
          }
        >
          {speakers.map((speaker, i) => (
            <S.StageLayer
              key={speaker.no}
              $state={i === active ? "on" : i === under ? "under" : "off"}
            >
              <Image
                src={speaker.photos[0].src}
                alt={i === active ? speaker.photos[0].alt : ""}
                fill
                placeholder="blur"
                sizes="(max-width: 64rem) 100vw, 600px"
                priority={i === 0}
              />
            </S.StageLayer>
          ))}
        </S.Stage>

        {/* key 를 바꿔 글이 사람마다 새로 올라오게 한다. */}
        <S.StageText key={current.no}>
          <small>
            {current.no} · {formatWhen(current.when)} · 사진{" "}
            {current.photos.length}장
          </small>
          <h4>
            <Mark logo={current.logo} />
            {who}
          </h4>
          <p>{current.topic}</p>
        </S.StageText>
      </div>

      <S.Picks>
        {speakers.map((speaker, i) => {
          const on = i === active;

          return (
            <li key={speaker.no}>
              <S.Pick
                type="button"
                $on={on}
                aria-current={on ? "true" : undefined}
                onClick={() => {
                  // 직접 골랐으면 그 뒤로는 자동으로 넘기지 않는다.
                  setAuto(false);
                  show(i);
                }}
              >
                <S.PickBar aria-hidden="true">
                  {on && (
                    <S.PickFill
                      $ms={DWELL}
                      $auto={auto}
                      $running={running}
                      onAnimationEnd={() => show((i + 1) % speakers.length)}
                    />
                  )}
                </S.PickBar>
                <S.PickThumb $on={on}>
                  <Image
                    src={speaker.photos[0].src}
                    alt=""
                    fill
                    placeholder="blur"
                    sizes="120px"
                  />
                </S.PickThumb>
                <span>
                  <small>
                    {speaker.no} · {formatWhen(speaker.when)}
                  </small>
                  <strong>
                    <Mark logo={speaker.logo} />
                    {speakerName(speaker)}
                  </strong>
                </span>
              </S.Pick>
            </li>
          );
        })}
      </S.Picks>
    </S.Showcase>
  );
}
