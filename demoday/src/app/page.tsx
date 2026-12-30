import { Alumni } from "@/components/Alumni";
import { Analytics } from "@/components/Analytics";
import { Audience } from "@/components/Audience";
import { Closing } from "@/components/Closing";
import { EventData } from "@/components/EventData";
import { Faq } from "@/components/Faq";
import { Hero } from "@/components/Hero";
import { Intro } from "@/components/Intro";
import { Judges } from "@/components/Judges";
import { Keynote } from "@/components/Keynote";
import { Partners } from "@/components/Partners";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { StarField } from "@/components/StarField";
import { Teams } from "@/components/Teams";
import { Timetable } from "@/components/Timetable";

export default function Home() {
  return (
    <>
      <EventData />
      <StarField />
      <SiteNav />
      <main id="top" className="relative z-1">
        <Hero />
        <Intro />
        <Keynote />
        <Timetable />
        <Teams />
        <Judges />
        <Audience />
        <Alumni />
        <Partners />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
      <Analytics />
    </>
  );
}
