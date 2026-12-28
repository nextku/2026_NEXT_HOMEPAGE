import type { CSSProperties } from "react";

import { JUDGES, SCHEDULE } from "@/lib/event";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/** 심사위원. 사진이 없어 큰 이름이 이 구역의 주인공이다(DESIGN.md 4-1). 참가 팀 바로 아래에 선다. */
const REVIEW = SCHEDULE.find((row) => row.title.startsWith("심사 총평"));

export function Judges() {
  return (
    <section id="judges" aria-labelledby="judges-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        <SectionHead
          id="judges-title"
          label="Judges"
          title="세 분이 여섯 팀의 발표를 심사합니다."
          lead={REVIEW ? `심사 총평과 시상은 ${REVIEW.time} 에 있습니다.` : undefined}
        />
        <Reveal className="stagger mt-9 md:mt-14">
          <ul className="grid gap-y-7 md:grid-cols-3 md:gap-x-10">
            {JUDGES.map((judge, i) => (
              <li key={judge.name} style={{ "--n": i } as CSSProperties}>
                <p aria-hidden className="display text-[16px] leading-none text-fg-3 md:text-[18px]">
                  JUDGE 0{i + 1}
                </p>
                <h3 className="head mt-1.5 text-[clamp(40px,6.2vw,76px)] leading-[1.1]">{judge.name}</h3>
                <p className="mt-1 text-[18px] font-bold text-fg-2 md:mt-2 md:text-[22px]">{judge.org}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
