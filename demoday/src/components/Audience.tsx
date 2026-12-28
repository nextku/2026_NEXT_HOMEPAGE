import type { CSSProperties } from "react";

import { AUDIENCE, EVENT } from "@/lib/event";
import { DotWord } from "./DotWord";
import { Reveal } from "./Reveal";
import { SectionLabel } from "./SectionHead";

/** 누가 오나. 점으로 찍은 큰 숫자가 왼쪽에, 다섯 부류가 오른쪽에 선다. */
const SCALE = EVENT.scale.replace("명", "").replace(/\s/g, "");
export function Audience() {
  return (
    <section aria-labelledby="audience-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto grid max-w-[1200px] gap-x-16 gap-y-10 lg:grid-cols-[5fr_6fr]">
        <Reveal>
          <SectionLabel short>Who comes</SectionLabel>
          <h2 id="audience-title" className="mt-4">
            <span className="sr-only">{SCALE}</span>
            <DotWord className="block text-[clamp(88px,25vw,190px)] leading-[0.92] whitespace-nowrap">{SCALE}</DotWord>
            <span className="head mt-2 block text-[clamp(28px,4.4vw,48px)]">명이 한자리에 모입니다.</span>
          </h2>
        </Reveal>
        <Reveal className="stagger lg:pt-14">
          <ul className="grid gap-y-6 md:gap-y-7">
            {AUDIENCE.map((group, i) => (
              <li key={group.who} className="grid grid-cols-[2.2rem_1fr] items-baseline" style={{ "--n": i } as CSSProperties}>
                <span className="display text-[18px] leading-none text-fg-3 md:text-[20px]">0{i + 1}</span>
                <div>
                  <h3 className="head text-[22px] md:text-[28px]">{group.who}</h3>
                  <p className="mt-0.5 text-[15px] text-fg-2 md:text-[17px]">{group.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
