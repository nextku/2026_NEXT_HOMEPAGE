import type { CSSProperties } from "react";

import { asset } from "@/lib/asset";
import { ALUMNI } from "@/lib/event";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/** 로고 글줄의 높이를 68 로 본 치수(소개 자료 "06 알럼나이")를 em 으로 옮긴다. */
const em = (n: number) => `${n / 68}em`;

/**
 * 알럼나이 기업. 칸을 두르지 않고 흰 한 가지 색 로고가 줄지어 선다.
 * 로고마다 바탕색이 달라 칸으로 세우면 눈이 바쁘다. 색을 빼고 한 줄에 높이를 맞춘다.
 */
export function Alumni() {
  return (
    <section aria-labelledby="alumni-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        <SectionHead
          id="alumni-title"
          label="Alumni"
          title="이 무대에서 시작한 팀들이 회사가 됐습니다."
          lead="NEXT 알럼나이가 만든 기업입니다."
        />
        <Reveal className="stagger mt-10 md:mt-16">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 md:gap-x-10 md:gap-y-14 lg:grid-cols-4">
            {ALUMNI.map((company, i) => {
              const [w, h] = company.box;
              return (
                <li key={company.name} className="group" style={{ "--n": i % 4 } as CSSProperties}>
                  {/* 글줄 하나의 높이(1em)에 로고를 세운다. 글줄 크기가 곧 로고 크기다. */}
                  <div className="flex h-[1em] items-center text-[31px] md:text-[42px]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 미리 만들어 둔 흰 한 가지 색 로고 */}
                    <img
                      src={asset(company.logo)}
                      alt=""
                      loading="lazy"
                      className={`logo-mono block flex-none ${company.photo ? "rounded-full object-cover grayscale" : "object-contain"}`}
                      style={{ width: em(w), height: em(h) }}
                    />
                  </div>
                  <h3 className="mt-3.5 text-[15px] font-bold text-fg md:mt-4 md:text-[17px]">{company.name}</h3>
                  <p className="mt-0.5 text-[13px] leading-[1.5] text-fg-3 md:text-[15px]">{company.fact}</p>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
