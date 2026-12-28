import { Reveal } from "./Reveal";

/**
 * 구역 이름표. 주황 점 세 줄(전광판의 한 칸), 흰 영문, 오른쪽으로 풀리는 주황 줄.
 * 주황은 글자가 아니라 점과 줄에 있다(DESIGN.md 2). 장식이라 읽는 프로그램에는 감춘다.
 */
export function SectionLabel({ children, short }: { children: string; short?: boolean }) {
  return (
    <div aria-hidden className="flex items-center gap-3 md:gap-4">
      <i className="led" />
      <span className="display text-[22px] leading-none text-fg uppercase md:text-[30px]">{children}</span>
      <span className={`h-px flex-1 bg-linear-to-r from-accent to-transparent ${short ? "max-w-[200px]" : "max-w-[340px]"}`} />
    </div>
  );
}

/** 구역 머리. 이름표 아래의 한글 문장이 제목이다. */
export function SectionHead({ id, label, title, lead }: { id: string; label: string; title: string; lead?: string }) {
  return (
    <Reveal>
      <SectionLabel>{label}</SectionLabel>
      <h2 id={id} className="head mt-4 max-w-[18em] text-[clamp(28px,4.4vw,56px)] text-balance md:mt-5">
        {title}
      </h2>
      {lead ? <p className="mt-3 max-w-[36em] text-[16px] text-fg-2 md:mt-4 md:text-[19px]">{lead}</p> : null}
    </Reveal>
  );
}
