import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { asset } from "@/lib/asset";
import { EVENT } from "@/lib/event";
import s from "./card.module.css";

/**
 * 공유 미리보기 그림(opengraph-image.jpg)의 원본.
 *
 * 그림은 이 화면을 1200 x 630 으로 찍은 것이다. 표지와 같은 사진, 글자, 서체를 쓰려고
 * 화면으로 만들었다. 날짜나 장소가 바뀌면 이 화면이 event.ts 를 따라 바뀌므로 다시
 * 찍기만 하면 된다. 찍는 법은 README 의 "공유 미리보기 그림"에 있다.
 *
 * 개발 서버에서만 열린다. 배포된 사이트에는 이 주소가 없다.
 */

export const metadata: Metadata = { robots: { index: false, follow: false } };

const [time] = EVENT.dayTime.split(" ").slice(-1);

export default function OgCard() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className={s.card}>
      <div className={s.art} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- 표지와 같은 치수로 놓는 사진 */}
        <img className={s.photo} src={asset("/ship/launch.webp")} alt="" />
        <div className={s.glow} />
        <span className={`${s.letters} ${s.sh} display`}>
          <span className={s.glyph}>S</span>
          <span className={s.glyph}>H</span>
        </span>
        <span className={`${s.letters} ${s.p} display`}>
          <span className={s.glyph}>P</span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.rocket} src={asset("/ship/body.webp")} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.smoke} src={asset("/ship/smoke.webp")} alt="" />
      </div>
      <div className={s.shade} />

      <p className={`${s.lock} display`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 작은 SVG 로고 */}
        <img className={s.logo} src={asset("/next-logo.svg")} alt="NEXT" />
        <span className={s.nth}>15th</span>
        <span className={s.demo}>DEMO DAY</span>
      </p>
      <p className={s.slogan} lang="en">
        Beyond Ideas, Into Reality.
      </p>

      <p className={`${s.date} display`}>
        {EVENT.dateDisplay}
        <span className={s.sat}>SAT</span>
      </p>
      <p className={s.meta}>
        {EVENT.venue}
        <span>{time}</span>
      </p>
    </main>
  );
}
