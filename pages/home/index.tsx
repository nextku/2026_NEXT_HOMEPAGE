import Head from "next/head";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";

// Style & Component & Constants
import * as S from "styles/home/style";
import { Partners } from "constants/partners";
import { RECRUIT, isRecruiting } from "constants/recruit";
import { SEASON, SEASON_DEMODAY } from "constants/season";
import { ORGANIZATION_LD, WEBSITE_LD } from "constants/seo";
import Sticky from "components/sticky";
import SeasonStrip from "components/home/SeasonStrip";
import DemodayCall from "components/home/DemodayCall";
import WrittenTagline from "components/hero/WrittenTagline";
import { useScrollLock } from "lib/useScrollLock";

// 히어로 워드마크는 canvas 기반이라 서버에서 그릴 수 없다.
const ParticleWordmark = dynamic(
  () => import("components/hero/ParticleWordmark"),
  {
    ssr: false,
  },
);

// AOS 동적 로드 (SSR 방지)
const AOS = dynamic(() => import("aos"), { ssr: false });

// Lottie 애니메이션 동적 로드
const RocketLottie = dynamic(
  () => import("components/lottie/lottie").then((mod) => mod.RocketLottie),
  { ssr: false },
);
const LaptopLottie = dynamic(
  () => import("components/lottie/lottie").then((mod) => mod.LaptopLottie),
  { ssr: false },
);
const SessionLottie = dynamic(
  () => import("components/lottie/lottie").then((mod) => mod.SessionLottie),
  {
    ssr: false,
  },
);
const ProjectLottie = dynamic(
  () => import("components/lottie/lottie").then((mod) => mod.ProjectLottie),
  {
    ssr: false,
  },
);
const DemodayLottie = dynamic(
  () => import("components/lottie/lottie").then((mod) => mod.DemodayLottie),
  {
    ssr: false,
  },
);

// Static Assets
import Logo from "public/assets/logo.png";
import MainBG from "public/assets/Rocket_Background.jpg";
import Text from "public/assets/Accelerate_Your_Potential_new.svg";
import RecruitRocket from "public/assets/joinus_rocket.png";

export default function Main() {
  const router = useRouter();
  /*
   * 이전에는 true 로 시작해 모집이 끝난 뒤에도 '지원하기' 팝업이 계속 떴다.
   * 서버와 브라우저의 시각이 다르면 hydration 이 어긋나므로 첫 렌더에서는 닫아두고
   * 마운트된 뒤 기간을 확인해 연다.
   */
  const [recruitPopupOpen, setRecruitPopupOpen] = useState(false);
  // 팝업이 떠 있는 동안 뒤 페이지는 움직이지 않는다.
  useScrollLock(recruitPopupOpen);

  useEffect(() => {
    if (isRecruiting()) setRecruitPopupOpen(true);
  }, []);

  /*
   * 옛 주소 /home 으로 들어오면 "/?from=home" 으로 넘어온다(next.config.js).
   * 그 꼬리표는 리다이렉트가 맞물려 도는 것을 막으려고 붙인 것이라 화면에는
   * 필요 없다. 페이지를 다시 받지 않고 주소 표시만 "/" 로 바꾼다.
   */
  useEffect(() => {
    if (router.query.from !== "home") return;
    router.replace("/", undefined, { shallow: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.query.from]);

  useEffect(() => {
    import("aos").then((AOS) => {
      AOS.default.init();
    });
  }, []);

  useEffect(() => {
    if (!recruitPopupOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setRecruitPopupOpen(false);
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [recruitPopupOpen]);

  return (
    <S.PageShell>
      <Head>
        {/*
          이 제목은 건드리지 않는다. 이미 검색 순위가 잡힌 문구다.

          한때 구글 OAuth 동의 화면의 앱 이름과 맞추려고 바꿨었는데, 심사가
          보는 것은 title 이 아니라 홈페이지에 '보이는' 이름과 설명이다.
          푸터의 <h3>고려대학교 소프트웨어 창업학회 NEXT</h3> 와 그 아래 한 줄이
          그 몫을 하므로 제목을 손댈 이유가 없다.

          description 도 여기에 두지 않는다. _app.tsx 에 전역으로 이미 있어서
          하나 더 쓰면 태그가 둘이 되고, 검색엔진이 어느 쪽을 쓸지 알 수 없어진다.
        */}
        <title>고려대 소프트웨어 창업 학회 | NEXT : HOME</title>
        {/*
          홈에서만 description 을 덮어쓴다. 전역 문구는 홍보 문장이라 "이 앱이
          무엇을 하는가" 를 답하지 않는데, 구글 OAuth 브랜딩 검사가 그것을 본다.
          _app.tsx 와 같은 key 를 써야 태그가 하나로 합쳐진다.
          기존 검색 키워드(고려대학교·소프트웨어·창업학회·NEXT)는 그대로 담았다.
        */}
        <meta
          key="description"
          name="description"
          content="고려대학교 소프트웨어 창업학회 NEXT 공식 웹사이트입니다. 2014년에 시작한 대학생 창업학회로, Sume·지디벤처스(ZDVC)·조코딩·천명·스페이스점프를 창업한 사람들이 NEXT 출신입니다. 학회 소개와 활동, 신입 부원 모집을 안내하며 학회원은 구글 계정으로 로그인해 채용·투자·행사 정보를 확인할 수 있습니다."
        />
        <meta
          name="google-site-verification"
          content="YdrWjel7OcCUGNmuvaV86uwaB_ZEqJsOqOoV-rKi6vA"
        />
        {/*
          학회와 사이트에 대한 구조화 데이터. 화면에는 안 보이고 검색엔진이 읽는다.
          첫 화면에 한 번만 둔다. 내용은 constants/seo.ts.
        */}
        <script
          key="ld-organization"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_LD) }}
        />
        <script
          key="ld-website"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_LD) }}
        />
        {/*
          모집 팝업의 워드마크를 미리 받아둔다.

          팝업은 hydration 이 끝난 뒤에 열리는데, 그때 처음 요청하면 로고 자리가
          잠깐 비어 보인다. 여기에 적어두면 HTML 을 읽는 순간 함께 받으므로
          팝업이 열릴 때는 이미 캐시에 있다.

          모집 기간이 아니면 팝업이 안 뜨므로 18KB 를 헛으로 받는다. 그런데
          모집 여부는 시각으로 판단하는 값이라 서버와 브라우저의 답이 갈릴 수
          있고, 갈리면 이 태그가 hydration 을 흔든다. 헛걸음 한 번이 더 싸다.
        */}
        <link
          rel="preload"
          as="image"
          href="/assets/new_logo(wh).svg"
          type="image/svg+xml"
        />
      </Head>
      {/* <Intro></Intro> */}
      <S.Container>
        {recruitPopupOpen && (
          <S.RecruitPopupBackdrop
            role="presentation"
            onClick={() => setRecruitPopupOpen(false)}
          >
            <S.RecruitPopup
              role="dialog"
              aria-modal="true"
              aria-labelledby="recruit-popup-title"
              onClick={(event) => event.stopPropagation()}
            >
              <S.RecruitPopupCanvas>
                <S.RecruitPopupGlow />
                <S.RecruitPopupClose
                  type="button"
                  aria-label="리크루팅 안내 닫기"
                  onClick={() => setRecruitPopupOpen(false)}
                >
                  ×
                </S.RecruitPopupClose>
                <S.RecruitPopupContent>
                  <S.RecruitPopupEyebrow>
                    Who's NEXT? - {RECRUIT.generation}th Recruiting
                  </S.RecruitPopupEyebrow>
                  <h2 id="recruit-popup-title">
                    세상을 바꿀 다음 여정에
                    <br />
                    함께할{" "}
                    <S.RecruitPopupWordmark
                      src="/assets/new_logo(wh).svg"
                      alt="NEXT"
                    />
                    를 찾습니다
                  </h2>
                  <S.RecruitPopupPeriod>
                    <span>지원 기간</span>
                    {RECRUIT.display}
                  </S.RecruitPopupPeriod>
                  <S.RecruitPopupButton
                    type="button"
                    onClick={() => router.push("/join")}
                  >
                    {RECRUIT.generation}기 지원하기
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h13M12.5 6l6 6-6 6" />
                    </svg>
                  </S.RecruitPopupButton>
                </S.RecruitPopupContent>
                <S.RecruitPopupRocket aria-hidden="true">
                  <Image
                    src={RecruitRocket}
                    alt=""
                    layout="fill"
                    objectFit="contain"
                    priority
                  />
                </S.RecruitPopupRocket>
              </S.RecruitPopupCanvas>
            </S.RecruitPopup>
          </S.RecruitPopupBackdrop>
        )}
        <S.MainContainer>
          <S.MainWrapper>
            <S.MainTextWrapper>
              <WrittenTagline />
            </S.MainTextWrapper>
            <S.VisuallyHidden>
              NEXT · 고려대학교 소프트웨어 창업학회
            </S.VisuallyHidden>
            <S.ParticleMark>
              <ParticleWordmark
                src={Logo.src}
                intro={{ delay: 500, duration: 1300 }}
              />
            </S.ParticleMark>
            <S.MainTextLionWrapper>
              <h2>고려대학교</h2>
            </S.MainTextLionWrapper>
          </S.MainWrapper>
          {/*
              이번 기수 활동 기록(ACTIVITIES 의 Archive 탭)으로 가는 링크와, 데모데이
              공개 사이트로 가는 참관 신청 버튼. 그 사이트는 따로 배포된 앱이라
              <a> 로 연다. 신청은 거기서 이벤터스로 이어진다.
          */}
          <S.HeroFoot>
            <S.HeroLinks>
              <Link href="/activities/archive" passHref legacyBehavior>
                <S.HeroLink>
                  <small>{SEASON.term}</small>
                  <strong>
                    {SEASON.generation}기 활동 보기
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h13M12.5 6l6 6-6 6" />
                    </svg>
                  </strong>
                </S.HeroLink>
              </Link>
              <S.HeroTicket href={SEASON_DEMODAY.site}>
                <span>
                  <b>{SEASON_DEMODAY.ticket.date}</b>
                  <i>{SEASON_DEMODAY.ticket.day}</i>
                </span>
                <strong>
                  데모데이 참관 신청
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h13M12.5 6l6 6-6 6" />
                  </svg>
                </strong>
              </S.HeroTicket>
            </S.HeroLinks>
          </S.HeroFoot>
          {/* 배경 이미지 최적화 */}
          {/*
              모바일에서 contain 이면 사진이 화면을 못 채워 위아래에 검정 띠가 남고
              텍스트가 사진 안에 갇혀 화면 중앙과 어긋난다. 항상 채운다.

              로켓은 사진 가로의 41% 지점에 있다. 가운데 기준으로 자르면 세로로
              긴 화면에서 로켓이 왼쪽 4분의 1까지 밀린다. 가로 기준을 36% 로 두면
              좁은 화면에서 로켓이 가운데로 오고, 넓은 화면은 사진이 가로를 꽉
              채우므로 달라지지 않는다.
            */}
          <S.HeroBackdrop>
            <div>
              <Image
                src={MainBG}
                alt=""
                layout="fill"
                objectFit="cover"
                objectPosition="36% 50%"
                priority
              />
            </div>
          </S.HeroBackdrop>
        </S.MainContainer>
        <S.Section1>
          <div data-aos="fade-right">
            <LaptopLottie />
          </div>
          <div>
            <S.HomeTwoTextWrapper data-aos="fade">
              <Image
                src={Text}
                alt="Main Text"
                width={600}
                height={300}
                priority
              />
            </S.HomeTwoTextWrapper>
            <p
              style={{
                marginTop: "5rem",
                fontWeight: "700",
                fontSize: "3rem",
              }}
              data-aos="fade"
            >
              고려대학교 소프트웨어 창업학회
              <S.NextInlineLogo src={Logo.src} alt="NEXT" />는
            </p>
            <p style={{ marginTop: "10rem" }} data-aos="fade">
              다양한 전공과 경험을 가진 대학생들이 모여
              <br />
              함께 <b>소프트웨어/ IT 창업</b>을 통해
              <br />
              세상의 여러 문제를 해결해 나가는 학회입니다
            </p>
            {/*
              언제 시작했고 지금 몇 기인지를 글자로 적는다. 검색 결과와 AI 답변은
              이런 문장을 그대로 가져다 쓴다. 연도는 ABOUT 의 연혁·인사말과 같다.
            */}
            <S.Origin data-aos="fade">
              2014년 멋쟁이사자처럼 고려대에서 시작해, 2018년 NEXT로 이름을
              바꾸며 창업학회가 됐습니다. {SEASON.term} 현재 {SEASON.generation}기가 활동하고
              있습니다.
            </S.Origin>
          </div>
        </S.Section1>
        <Sticky></Sticky>
        <S.Section2>
          <S.TextWrapper data-aos="fade">
            <span>
              <b>What We Do</b>
            </span>
          </S.TextWrapper>
          <S.LottieContainer>
            <S.LottieWrapper data-aos="zoom-in" data-aos-delay="100">
              <SessionLottie />
              <h2>Session</h2>
              <p>필수 기술 스택 습득</p>
            </S.LottieWrapper>
            <S.LottieWrapper data-aos="zoom-in" data-aos-delay="300">
              <ProjectLottie />
              <h2>Project</h2>
              <p>팀별 실전 제품 개발</p>
            </S.LottieWrapper>
            <S.LottieWrapper data-aos="zoom-in" data-aos-delay="500">
              <DemodayLottie />
              <h2>Demoday</h2>
              <p>제품 발표와 심사</p>
            </S.LottieWrapper>
            <S.ArrowBG></S.ArrowBG>
          </S.LottieContainer>

          <S.FinaleWrapper data-aos="zoom-in" data-aos-delay="100">
            <RocketLottie />
            <p>창업 경진대회 및 VC 투자 유치</p>
            <h2>"창업"</h2>
          </S.FinaleWrapper>
          <div
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "6rem",
            }}
          >
            <Link href="/activities" passHref legacyBehavior>
              <S.MoreBtn as="a">
                <span>Activities 자세히 보기</span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h13M12.5 6l6 6-6 6" />
                </svg>
              </S.MoreBtn>
            </Link>
          </div>
        </S.Section2>
        <SeasonStrip />
        <DemodayCall />
        <S.Section2 style={{ background: "black" }}>
          <S.TextWrapper data-aos="fade">
            <span>
              <b>Partners</b>
            </span>
            <p
              style={{
                marginTop: "4rem",
                marginBottom: "4rem",
                fontWeight: "700",
              }}
            >
              <span>
                고려대학교 소프트웨어 창업학회 &nbsp;
                <S.NextInlineLogo2
                  src={Logo.src}
                  alt="NEXT"
                  width="100px"
                  marginLeft="2px"
                  marginRight="3px"
                />
                와 함께하는
              </span>
            </p>
          </S.TextWrapper>
          <S.PartnerContainer>
            {Partners.map(({ name, label, src }) => (
              <div key={name} data-aos="fade">
                <Image
                  alt={label}
                  src={src}
                  width={200}
                  height={100}
                  layout="responsive"
                />
              </div>
            ))}
          </S.PartnerContainer>
          <div
            style={{
              width: "100%",
              maxWidth: "116rem",
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "3.2rem",
            }}
          >
            <Link href="/about/partners#contact" passHref legacyBehavior>
              <S.MoreBtn as="a">
                <span>제휴·후원 문의</span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h13M12.5 6l6 6-6 6" />
                </svg>
              </S.MoreBtn>
            </Link>
          </div>
        </S.Section2>
      </S.Container>
      <S.Footer>
        <S.FooterTop>
          <div>
            <h3>고려대학교 소프트웨어 창업학회 NEXT</h3>
            <p style={{ marginTop: "1rem" }}>
              email |{" "}
              <a href="mailto:nextku.contact@gmail.com">
                nextku.contact@gmail.com
              </a>
            </p>
          </div>
          <S.FooterContacts>
            <p>대표 이성민 · 010-8693-1884</p>
            <p>부대표 박보겸 · 010-3185-7117</p>
          </S.FooterContacts>
        </S.FooterTop>

        <S.FooterBottom>
          <S.FooterMeta>
            <S.FooterCopyright>NEXT 2026 All Rights Reserved</S.FooterCopyright>
            <S.FooterLegal>
              <a href="/privacy">개인정보처리방침</a>
              <a href="/terms">이용약관</a>
            </S.FooterLegal>
          </S.FooterMeta>
          <S.FooterSocials>
            <a
              href="https://www.linkedin.com/company/nextxlikelion/posts/?feedView=all"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="NEXT 링크드인"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <path d="M7.5 10.5V17M7.5 7.4v.1M11.5 17v-3.6a2.4 2.4 0 014.8 0V17" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/next_koreauniv/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="NEXT 인스타그램"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="3.8" />
                <path d="M17.3 6.8v.01" />
              </svg>
            </a>
          </S.FooterSocials>
        </S.FooterBottom>
      </S.Footer>
    </S.PageShell>
  );
}
