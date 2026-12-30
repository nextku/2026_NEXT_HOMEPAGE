import type { Metadata, Viewport } from "next";
import { Big_Shoulders } from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

// 큰 영문과 숫자. opsz 축을 받아 Display 컷으로 쓴다(globals.css 의 .display).
const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  axes: ["opsz"],
  // 큰 글자가 다른 서체로 먼저 보였다가 바뀌면 로켓의 자리가 어긋나 보인다. 올 때까지 비워 둔다.
  display: "block",
});

/**
 * 이 사이트의 대표 주소. 같은 화면이 배포 주소(vercel.app)로도 열리므로,
 * 검색엔진과 공유 미리보기에는 NEXT 도메인 아래의 주소가 원본이라고 알린다.
 */
const SITE_ORIGIN = "https://www.next-ku.com";
const SITE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "/";

/** 검색 결과에 뜨는 제목과 설명. 어느 학회의 행사인지와 언제, 어디서, 누가, 얼마인지를 담는다. */
const searchTitle = "NEXT 15기 데모데이 출항(SHIP) | 고려대 창업학회";
const searchDescription =
  "2027년 1월 23일(토) 12:30, 디캠프 선릉. 고려대 소프트웨어 창업학회 NEXT의 여섯 창업팀이 제품을 발표하는 대학생 스타트업 데모데이입니다. 이동건 마이리얼트립 대표, 이태양 토스 공동창업자 키노트. 참관 무료, 1월 22일까지 신청.";

/** 메신저와 SNS 의 공유 미리보기 문구. */
const title = "NEXT 15기 데모데이 출항(SHIP) · 2027년 1월 23일";
const description =
  "고려대학교 소프트웨어 창업학회 NEXT 15기 여섯 팀이 8주 동안 만든 제품을 발표합니다. 2027년 1월 23일(토) 12:30, 디캠프 선릉 6층 이벤트홀.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: searchTitle,
  description: searchDescription,
  alternates: { canonical: SITE_PATH },
  openGraph: {
    type: "website",
    url: SITE_PATH,
    siteName: "고려대학교 소프트웨어 창업학회 NEXT",
    locale: "ko_KR",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={bigShoulders.variable}
      suppressHydrationWarning
    >
      <head>
        {/* 등장 움직임은 스크립트가 있을 때만 건다. 없으면 내용이 처음부터 보인다. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
