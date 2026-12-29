import type { CSSProperties } from "react";

import { asset } from "@/lib/asset";
import { TEAMS, TEAMS_NOTE } from "@/lib/event";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/** 참가 팀. 로고와 이름만 싣는다. 아이템은 공개하지 않는다(DESIGN.md 참가 팀). */
export function Teams() {
  return (
    <section id="teams" aria-labelledby="teams-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        <SectionHead id="teams-title" label="Pitching Teams" title="15기 여섯 팀이 무대에 오릅니다." lead={TEAMS_NOTE} />
        <Reveal className="stagger mt-10 md:mt-16">
          <ol className="grid gap-x-12 gap-y-7 md:grid-cols-2 md:gap-y-12 xl:grid-cols-3 xl:gap-x-8">
            {TEAMS.map((team, i) => (
              <li key={team.name} className="team" style={{ "--n": i } as CSSProperties}>
                <div className="grid grid-cols-[84px_1fr] items-center gap-x-5 md:grid-cols-[120px_1fr] md:gap-x-7">
                  <div
                    className={`team-logo squircle relative size-[84px] overflow-hidden [--r:18px] md:size-[120px] md:[--r:24px] ${team.light ? "bg-fg" : "bg-surface"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- 미리 줄여 둔 로고 */}
                    <img src={asset(team.logo)} alt="" loading="lazy" className="size-full object-cover" />
                  </div>
                  <div>
                    <p className="display text-[16px] leading-none text-fg-3 md:text-[18px]">TEAM 0{i + 1}</p>
                    <h3 className="head mt-1.5 text-[26px] md:text-[28px] lg:text-[36px]">{team.name}</h3>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}
