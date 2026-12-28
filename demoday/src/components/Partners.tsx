import { asset } from "@/lib/asset";
import { PARTNERS } from "@/lib/event";
import { DotIcon } from "./DotIcon";
import { Marquee } from "./Marquee";
import { SectionHead } from "./SectionHead";

const half = Math.ceil(PARTNERS.length / 2);
const ROWS = [PARTNERS.slice(0, half), PARTNERS.slice(half)];

const TICKER = ["SHIP", "2027. 01. 23 SAT", "NEXT 15TH DEMO DAY", "DCAMP SEOLLEUNG"];

/** 파트너. 로고가 두 줄로 서로 반대쪽으로 흐르고, 그 아래로 큰 글자 띠가 지나간다. */
export function Partners() {
  return (
    <section aria-labelledby="partners-title" className="py-14 md:py-24">
      <div className="px-(--gutter)">
        <div className="mx-auto max-w-[1200px]">
          <SectionHead id="partners-title" label="Partners" title="NEXT와 함께하는 파트너입니다." />
        </div>
      </div>

      <div className="mt-9 grid gap-3 md:mt-14 md:gap-4">
        {ROWS.map((row, r) => (
          <Marquee key={r} seconds={r ? 52 : 44} reverse={r === 1} gap={12}>
            {row.map((partner) => (
              <span
                key={partner.label}
                className="squircle flex h-[72px] w-[150px] flex-none flex-col items-center justify-center gap-1 bg-fg [--r:14px] md:h-[96px] md:w-[200px] md:gap-1.5 md:[--r:18px]"
              >
                {partner.caption ? (
                  <span className="text-[11px] leading-none font-semibold text-bg md:text-[13px]">{partner.caption}</span>
                ) : null}
                {/* eslint-disable-next-line @next/next/no-img-element -- 형식이 제각각인 로고(svg, png, jpg) */}
                <img
                  src={asset(partner.src)}
                  alt={partner.label}
                  loading="lazy"
                  className={`max-h-[42px] object-contain md:max-h-[56px] ${
                    partner.wide ? "w-[130px] md:w-[174px]" : "max-w-[112px] md:max-w-[150px]"
                  }`}
                />
              </span>
            ))}
          </Marquee>
        ))}
      </div>

      {/* 큰 글자 띠. 장식이다. */}
      <Marquee seconds={38} gap={28} className="mt-12 md:mt-20">
        {TICKER.map((word) => (
          <span key={word} aria-hidden className="flex flex-none items-center gap-7">
            <span className="display outline-type text-[clamp(56px,11vw,150px)] leading-none whitespace-nowrap">{word}</span>
            <DotIcon name="rocket" size={44} />
          </span>
        ))}
      </Marquee>
    </section>
  );
}
