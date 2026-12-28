import type { CSSProperties } from "react";

import { asset } from "@/lib/asset";
import { JUDGES, SCHEDULE } from "@/lib/event";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/**
 * 심사위원. 사진이 없어 큰 이름이 이 구역의 주인공이다(DESIGN.md 4-1). 참가 팀 바로 아래에 선다.
 * 소속사 로고는 좁은 화면에서는 이름 오른쪽의 빈 자리에, 넓은 화면에서는 이름 위에 선다.
 */
const em = (n: number) => `${n / 68}em`;
const REVIEW = SCHEDULE.find((row) => row.title.startsWith("심사 총평"));
/** 제목에 쓰는 인원. 다섯 분을 넘기면 숫자로 적는다. */
const COUNT = ["", "한", "두", "세", "네", "다섯"][JUDGES.length] ?? `${JUDGES.length}`;

export function Judges() {
  return (
    <section id="judges" aria-labelledby="judges-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        <SectionHead
          id="judges-title"
          label="Judges"
          title={`${COUNT} 분의 심사위원이 함께합니다.`}
          lead={REVIEW ? `심사 총평과 시상은 ${REVIEW.time} 에 있습니다.` : undefined}
        />
        <Reveal className="stagger mt-9 md:mt-14">
          {/* 네 분이라 중간 폭에서는 두 줄, 넓은 화면에서는 한 줄이다. */}
          <ul className="grid gap-y-7 md:grid-cols-2 md:gap-x-10 md:gap-y-14 lg:grid-cols-4 lg:gap-x-8">
            {JUDGES.map((judge, i) => (
              <li
                key={judge.name}
                className="flex items-center justify-between gap-x-5 md:flex-col-reverse md:items-start md:justify-end md:gap-y-6"
                style={{ "--n": i } as CSSProperties}
              >
                <div>
                  <p aria-hidden className="display text-[16px] leading-none text-fg-3 md:text-[18px]">
                    JUDGE 0{i + 1}
                  </p>
                  <h3 className="head mt-1.5 text-[clamp(40px,5.6vw,72px)] leading-[1.1]">{judge.name}</h3>
                  <p className="mt-1 text-[18px] font-bold text-fg-2 md:mt-2 md:text-[22px]">{judge.org}</p>
                </div>
                {/* 글줄 하나의 높이(1em)에 로고를 세운다. 알럼나이 구역과 같은 방식이다. */}
                <div className="flex h-[1em] flex-none items-center text-[38px] md:text-[44px]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 미리 만들어 둔 흰 한 가지 색 로고 */}
                  <img
                    src={asset(judge.logo)}
                    alt=""
                    loading="lazy"
                    className="logo-mono block flex-none object-contain"
                    style={{ width: em(judge.box[0]), height: em(judge.box[1]) }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
