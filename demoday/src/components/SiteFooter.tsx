import { asset } from "@/lib/asset";
import { EVENT, ORG } from "@/lib/event";
import { DotIcon } from "./DotIcon";

/**
 * 푸터. 구역이 아니라 맺음이라 주황을 쓰지 않는다(DESIGN.md 4-1).
 * 눈이 먼저 닿는 것은 큰 영문으로 적은 두 채널이고, 연락처는 학회 이름 아래 한 줄로 적는다.
 */
export function SiteFooter() {
  const { representative } = ORG;

  return (
    <footer className="relative z-1 px-(--gutter) pt-10 pb-[max(40px,env(safe-area-inset-bottom))] md:pt-16 md:pb-14">
      <div className="mx-auto max-w-[1200px]">
        {/* 맺음의 줄 하나. 내비에 로고가 늘 떠 있어 로고는 맨 아래 저작권 줄에 둔다. */}
        <span aria-hidden className="block h-px bg-linear-to-r from-line to-transparent" />

        <div className="mt-8 grid gap-y-9 md:mt-12 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-x-16">
          <div>
            <p className="head text-[20px] md:text-[26px]">{EVENT.host}</p>
            {/* 이름표를 따로 달지 않는다. 명함처럼 한 줄로 풀어 적고, 좁으면 메일이 다음 줄로 내려간다. */}
            <address className="mt-2 flex flex-wrap items-center gap-x-7 text-[17px] text-fg not-italic md:mt-3">
              <span className="flex min-h-11 items-center gap-x-2.5">
                <span className="text-fg-3">대표</span>
                {representative.name}
                <a
                  href={`tel:${representative.phone.replaceAll("-", "")}`}
                  className="inline-flex min-h-11 items-center whitespace-nowrap tabular-nums underline-offset-[6px] hover:underline"
                >
                  {representative.phone}
                </a>
              </span>
              <a
                href={`mailto:${EVENT.contact}`}
                className="inline-flex min-h-11 items-center underline-offset-[6px] hover:underline"
              >
                {EVENT.contact}
              </a>
            </address>
          </div>

          <ul className="flex flex-wrap gap-x-10 lg:flex-col">
            {ORG.channels.map((channel) => (
              <li key={channel.label}>
                <a
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group display inline-flex items-start gap-[0.14em] text-[clamp(44px,13vw,64px)] leading-[1.02] text-fg uppercase lg:text-[72px]"
                >
                  <span className="mr-[0.06em] self-center">
                    <DotIcon name={channel.icon} size="0.74em" />
                  </span>
                  {channel.label}
                  <span
                    aria-hidden
                    className="mt-[0.16em] font-sans text-[0.42em] leading-none font-semibold transition-transform duration-[240ms] ease-(--ease) group-hover:translate-x-[3px] group-hover:-translate-y-[3px] motion-reduce:transition-none"
                  >
                    ↗
                  </span>
                  <span className="sr-only">(NEXT {channel.name}, 새 창)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-1 text-[14px] text-fg-3 md:mt-14">
          <nav aria-label="NEXT 사이트">
            <ul className="flex flex-wrap gap-x-4 md:gap-x-6">
              {ORG.pages.map((page) => (
                <li key={page.label}>
                  <a
                    href={page.href}
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:text-fg hover:underline"
                  >
                    {page.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <p className="flex min-h-11 items-center gap-2.5">
            © 2026
            {/* eslint-disable-next-line @next/next/no-img-element -- 작은 SVG 로고 */}
            <img src={asset("/next-logo.svg")} alt="NEXT" width={71} height={16} />
          </p>
        </div>
      </div>
    </footer>
  );
}
