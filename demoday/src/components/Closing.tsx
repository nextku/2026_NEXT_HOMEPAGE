import { EVENT, VENUE } from "@/lib/event";
import { DotWord } from "./DotWord";
import { Reveal } from "./Reveal";
import { Signup } from "./Signup";

/** 마무리. 포스터처럼 점으로 찍은 DEMO DAY 아래에 날짜, 오시는 길, 신청을 둔다. */
export function Closing() {
  return (
    <section id="visit" aria-labelledby="closing-title" className="overflow-hidden px-(--gutter) pt-16 pb-20 md:pt-28 md:pb-32">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <DotWord className="block text-[calc((100vw-2*var(--gutter))/3.72)] leading-[0.86] whitespace-nowrap xl:text-[322px]">
            DEMO DAY
          </DotWord>
          <div className="mt-8 grid gap-x-12 gap-y-8 md:mt-12 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <h2 id="closing-title" className="head text-[clamp(28px,4.4vw,56px)]">
                <time dateTime={EVENT.startsAt}>1월 23일 토요일 12시 30분,</time>
                <br />
                디캠프 선릉에서 만납니다.
              </h2>
              <p className="mt-4 text-[16px] text-fg-2 md:text-[19px]">
                {VENUE.address} 이벤트홀
                <a
                  href={VENUE.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-3 inline-flex min-h-11 items-center font-semibold text-fg underline decoration-accent decoration-2 underline-offset-[6px]"
                >
                  지도 열기<span aria-hidden>&nbsp;↗</span>
                  <span className="sr-only">(네이버 지도, 새 창)</span>
                </a>
              </p>
            </div>
            <Signup />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
