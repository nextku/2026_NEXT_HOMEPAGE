import { asset } from "@/lib/asset";
import { KEYNOTE, SPEAKERS } from "@/lib/event";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/** 키노트. 사진 두 장이 이 구역의 주인공이다(DESIGN.md 4-1). 둘째 장은 한 칸 내려 선다. */
export function Keynote() {
  return (
    <section id="keynote" aria-labelledby="keynote-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        <SectionHead
          id="keynote-title"
          label="Keynote"
          title="선배 창업가의 창업 이야기"
          lead={`${KEYNOTE.time} · 주제는 ${KEYNOTE.topic}입니다.`}
        />
        <ul className="mt-9 grid gap-4 md:mt-14 md:grid-cols-2 md:gap-6">
          {SPEAKERS.map((speaker, i) => (
            <li key={speaker.name} className={i % 2 ? "md:mt-24" : ""}>
              <Reveal>
                <figure className="speaker squircle relative aspect-[4/5] overflow-hidden bg-surface [--r:28px]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 정해진 두 장, 미리 줄여 둔 webp */}
                  <img
                    src={asset(speaker.photo)}
                    alt={`${speaker.name} ${speaker.role}`}
                    loading="lazy"
                    className="speaker-photo absolute inset-0 size-full object-cover"
                    style={{ objectPosition: speaker.focus }}
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-linear-to-t from-bg via-bg/55 via-28% to-transparent to-58%"
                  />
                  {/* 위쪽 표기가 밝은 배경에서도 읽히게 위에서도 한 번 덮는다. */}
                  <div aria-hidden className="absolute inset-x-0 top-0 h-[28%] bg-linear-to-b from-bg/75 to-transparent" />
                  <p
                    aria-hidden
                    className="display absolute top-5 left-6 text-[20px] leading-none text-fg md:top-7 md:left-9 md:text-[26px]"
                  >
                    KEYNOTE 0{i + 1}
                  </p>
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 md:p-9">
                    <p className="head text-[clamp(44px,6.4vw,76px)] leading-[1.1]">{speaker.name}</p>
                    {/* 직함과 괄호 이력은 각각 한 덩어리로 줄이 바뀐다. 좁은 화면에서는 이력이 아랫줄로 내려간다. */}
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[19px] font-bold text-fg md:text-[24px]">
                      <span className="whitespace-nowrap">{speaker.role}</span>
                      {speaker.aside ? (
                        <span className="text-[15px] font-normal whitespace-nowrap text-fg-2 md:text-[17px]">
                          ({speaker.aside})
                        </span>
                      ) : null}
                    </p>
                    {speaker.note ? (
                      <p className="mt-0.5 text-[15px] text-fg-2 md:text-[17px]">{speaker.note}</p>
                    ) : null}
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
