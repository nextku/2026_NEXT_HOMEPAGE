import type { CSSProperties } from "react";

import { EVENT, PARTS, PAST } from "@/lib/event";
import { DotIcon } from "./DotIcon";
import { PhotoDrift } from "./PhotoDrift";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/** 무엇을 하는 날인가. 지난 데모데이의 사진이 먼저 보이고, 이날의 순서 다섯 가지가 선다. */
export function Intro() {
  return (
    <section aria-labelledby="intro-title" className="pt-20 pb-14 md:pt-32 md:pb-24">
      <div className="px-(--gutter)">
        <div className="mx-auto max-w-[1200px]">
          <SectionHead
            id="intro-title"
            label="Demo Day"
            title={EVENT.lead}
            lead="매 기수의 마지막 날, 만든 사람이 직접 무대에 올라 제품을 보여 줍니다."
          />
        </div>
      </div>

      <div className="mt-10 md:mt-14">
        <PhotoDrift photos={PAST} />
      </div>

      <div className="mt-16 px-(--gutter) md:mt-24">
        <Reveal className="stagger mx-auto max-w-[1200px]">
          <ol className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-5 md:gap-x-8">
            {PARTS.map((part, i) => (
              <li key={part.title} className="relative" style={{ "--n": i } as CSSProperties}>
                {/* 다음 순서로 이어지는 점선. 넓은 화면에서 그림 높이의 가운데를 지난다. */}
                {i < PARTS.length - 1 ? (
                  <span
                    aria-hidden
                    className="absolute top-[43px] right-[-20px] left-[108px] hidden border-t-2 border-dotted border-line md:block"
                  />
                ) : null}
                <DotIcon name={part.icon} size={88} />
                <h3 className="head mt-5 flex items-baseline gap-2 text-[22px] md:text-[26px]">
                  <span className="display text-[18px] text-fg-3 md:text-[20px]">0{i + 1}</span>
                  {part.title}
                </h3>
                <p className="mt-1.5 text-[15px] leading-[1.55] text-fg-2 md:text-[16px]">{part.detail}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}
