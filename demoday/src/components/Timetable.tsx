import type { CSSProperties } from "react";

import { asset } from "@/lib/asset";
import { SCHEDULE, SCHEDULE_END, SCHEDULE_NOTE, SPEAKERS } from "@/lib/event";
import { DotIcon } from "./DotIcon";
import { Reveal } from "./Reveal";
import { ScrollBar } from "./ScrollBar";
import { SectionHead } from "./SectionHead";

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** 순서마다 걸리는 시간(분). 하루 띠의 칸 너비가 된다. */
const SPANS = SCHEDULE.map((row, i) => {
  const end = i < SCHEDULE.length - 1 ? SCHEDULE[i + 1].time : SCHEDULE_END;
  return minutes(end) - minutes(row.time);
});
const TOTAL = SPANS.reduce((sum, span) => sum + span, 0);

/** 하루 띠 아래 이름표의 시각. 일정이 바뀌어도 따로 고치지 않도록 일정에서 읽는다. */
const startOf = (title: string) => SCHEDULE.find((row) => row.title.startsWith(title))?.time ?? "";

/** 타임테이블. 맨 위의 하루 띠가 다섯 시간을 한눈에 보여 주고, 아래에 큰 시각이 선다. */
export function Timetable() {
  return (
    <section id="program" aria-labelledby="program-title" className="px-(--gutter) py-14 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        <SectionHead
          id="program-title"
          label="Program"
          title="타임테이블"
          lead={SCHEDULE_NOTE}
        />

        {/* 하루 띠. 주황 칸이 주요 순서다. 같은 내용을 아래 목록이 글로 말한다. */}
        <Reveal className="mt-9 md:mt-14">
          <div aria-hidden>
            <div className="daybar flex h-4 gap-[3px] md:h-6">
              {SCHEDULE.map((row, i) => (
                <i
                  key={row.time}
                  className={row.major ? "bg-accent" : "bg-line"}
                  style={
                    {
                      width: `${(SPANS[i] / TOTAL) * 100}%`,
                      "--n": i,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
            <div className="display mt-2 flex justify-between text-[15px] leading-none text-fg-3 md:text-[18px]">
              <span>{SCHEDULE[0].time}</span>
              <span className="hidden sm:inline">{startOf("키노트")} KEYNOTE</span>
              <span className="hidden sm:inline">{startOf("팀 피칭")} PITCHING</span>
              <span className="hidden sm:inline">{startOf("심사 총평")} AWARDS</span>
              <span>{SCHEDULE_END}</span>
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-10 md:mt-14">
          <ScrollBar>
            <ol className="grid gap-y-6 md:gap-y-8">
              {SCHEDULE.map((row) => (
                <li
                  key={row.time}
                  className="grid grid-cols-[4.9rem_1fr] items-center gap-x-3 md:grid-cols-[11rem_1fr_auto] md:gap-x-8"
                >
                  <time
                    className={`display leading-none ${row.major ? "text-[36px] text-fg md:text-[68px]" : "text-[24px] text-fg-3 md:text-[36px]"}`}
                  >
                    {row.time}
                  </time>
                  <div>
                    <h3
                      className={
                        row.major
                          ? "head text-[22px] md:text-[34px]"
                          : "text-[17px] font-semibold text-fg-2 md:text-[20px]"
                      }
                    >
                      {row.title}
                    </h3>
                    {row.detail ? (
                      <p className={`mt-0.5 text-[15px] md:text-[17px] ${row.major ? "text-fg-2" : "text-fg-3"}`}>
                        {row.detail}
                      </p>
                    ) : (
                      // 키노트는 설명 대신 연사 두 분의 얼굴, 이름, 직책만 싣는다.
                      <ul className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-9 sm:gap-y-3 md:mt-4">
                        {SPEAKERS.map((speaker) => (
                          <li key={speaker.name} className="flex items-center gap-3 md:gap-3.5">
                            <span className="block size-11 flex-none overflow-hidden rounded-full md:size-14">
                              {/* eslint-disable-next-line @next/next/no-img-element -- 미리 줄여 둔 webp */}
                              <img
                                src={asset(speaker.photo)}
                                alt=""
                                loading="lazy"
                                className="size-full scale-[1.7] object-cover"
                                style={{
                                  objectPosition: speaker.focus,
                                  transformOrigin: speaker.focus,
                                }}
                              />
                            </span>
                            <p className="leading-[1.3]">
                              <span className="block text-[17px] font-bold text-fg md:text-[20px]">{speaker.name}</span>
                              {/* 괄호 이력은 한 덩어리로 줄이 바뀐다(좁은 화면에서 낱말 가운데가 끊기지 않게). */}
                              <span className="block text-[14px] text-fg-2 md:text-[16px]">
                                <span className="inline-block whitespace-nowrap">{speaker.role}</span>
                                {speaker.aside ? (
                                  <>
                                    {" "}
                                    <span className="inline-block whitespace-nowrap">({speaker.aside})</span>
                                  </>
                                ) : null}
                              </span>
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="hidden md:block">{row.icon ? <DotIcon name={row.icon} size={56} /> : null}</div>
                </li>
              ))}
            </ol>
          </ScrollBar>
        </Reveal>
      </div>
    </section>
  );
}
