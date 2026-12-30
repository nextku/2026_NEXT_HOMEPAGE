import type { CSSProperties } from "react";
import { FAQ } from "@/lib/event";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/**
 * 자주 묻는 질문. 큰 질문을 누르면 답이 펴진다. 답은 접혀 있어도 HTML 에 있다.
 * 브라우저의 details 를 그대로 써서 스크립트 없이 열리고 키보드로도 열린다.
 * 펴지고 접히는 움직임은 globals.css 의 .faq 에 있다(DESIGN.md 6 "답 펴짐").
 */
export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="px-(--gutter) py-14 md:py-24"
    >
      <div className="mx-auto grid max-w-[1200px] gap-x-16 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <SectionHead id="faq-title" label="FAQ" title="자주 묻는 질문" />
        <Reveal className="stagger lg:pt-10">
          <div>
            {FAQ.map(({ q, a }, i) => (
              <details
                key={q}
                open={i === 0}
                className="faq"
                style={{ "--n": i } as CSSProperties}
              >
                <summary className="flex min-h-11 cursor-pointer items-start justify-between gap-x-5 py-3 md:py-4">
                  <h3 className="head text-[20px] md:text-[26px]">{q}</h3>
                  <span aria-hidden className="faq-mark" />
                </summary>
                <div className="faq-answer">
                  <p className="max-w-[38em] pr-9 pb-5 text-[16px] text-fg-2 md:pb-7 md:text-[18px]">
                    {a}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
