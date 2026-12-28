/*
 * 데모데이 공개 사이트(이 레포의 demoday/)가 배포된 곳.
 *
 * 그 사이트는 Next 16 앱이라 이 앱과 따로 빌드되고 따로 배포된다. 방문자에게는
 * www.next-ku.com/demoday 한 주소로 보이도록 아래 rewrites 가 요청을 넘긴다.
 * 배포 주소가 바뀌면 Vercel 환경 변수 DEMODAY_ORIGIN 으로 덮어쓴다.
 *
 * 배포별 주소(next-demoday-<해시>-...vercel.app)는 Vercel 로그인으로 막혀 있다.
 * 누구에게나 열리는 운영 주소만 적는다.
 */
const DEMODAY_ORIGIN = (
    process.env.DEMODAY_ORIGIN || "https://next-demoday.vercel.app"
).replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
    typescript: { ignoreBuildErrors: true },
    reactStrictMode: true,
    compiler: {
        styledComponents: true,
    },
    compress: true, // Gzip & Brotli 압축 활성화
    async redirects() {
        /*
         * 한때 섹션 컴포넌트가 pages/ 아래에 있었다. Next 는 pages/ 의 모든 파일을
         * 주소로 만들기 때문에 /activities/components/demoday 같은 URL 이 실제로
         * 열렸고, 그대로 색인됐다. 컴포넌트를 components/ 로 옮긴 뒤 그 주소들이
         * 404 가 되어, 검색결과의 하위 링크("최종 데모데이", "NEXT 로고")를 누르면
         * 없는 페이지로 갔다.
         *
         * 404 로 두면 구글이 지워줄 때까지 몇 주 동안 깨진 링크가 노출된다.
         * 해당 내용이 지금 어느 탭에 있는지 알고 있으므로 그 탭으로 넘긴다.
         * 탭 키는 pages/about, pages/activities 의 items 와 같아야 한다.
         */
        const gone = [
            ["/about/components/greeting", "/about"],
            ["/about/components/history", "/about/history"],
            ["/about/components/achievement", "/about/achievement"],
            ["/about/components/partners", "/about/partners"],
            // introduction 탭은 지금 없다. 성격이 가장 가까운 인사말로 보낸다.
            ["/about/components/introduction", "/about"],
            ["/activities/components/curriculum", "/activities"],
            ["/activities/components/whynext", "/activities/why-next"],
            ["/activities/components/session", "/activities/session"],
            ["/activities/components/project", "/activities/project"],
            ["/activities/components/demoday", "/activities/demoday"],
        ];

        /*
         * 탭이 쿼리(?key=N)였던 때의 주소를 탭별 주소로 넘긴다. 이미 공유된
         * 링크와 검색엔진에 잡힌 주소가 있어서다. 대응은 constants/sections.ts 의
         * key 와 같아야 한다.
         *
         * 첫 탭(key=1)은 여기 넣지 않는다. 리다이렉트는 쿼리를 그대로 달고
         * 넘어가므로 "/about?key=1 → /about?key=1" 이 되어 끝없이 돈다. 첫 탭은
         * 주소가 그대로라 넘길 필요가 없고, 남은 쿼리는 화면에서 지운다
         * (components/layout/SectionPage).
         */
        const legacyTabs = [
            ["/about", "2", "/about/history"],
            ["/about", "3", "/about/achievement"],
            ["/about", "4", "/about/partners"],
            ["/activities", "5", "/activities/why-next"],
            ["/activities", "2", "/activities/session"],
            ["/activities", "3", "/activities/project"],
            ["/activities", "4", "/activities/demoday"],
            ["/activities", "6", "/activities/archive"],
        ];

        return [
            /*
             * 홈은 도메인 루트(/)에서 바로 열린다. 전에는 / 를 /home 으로 영구
             * 리다이렉트했는데, 대표 주소가 스스로 다른 곳으로 넘어가는 꼴이라 없앴다.
             *
             * 옛 주소 /home 은 홈으로 넘긴다. 다만 목적지를 "/" 가 아니라
             * "/?from=home" 으로 둔다. 영구 리다이렉트는 브라우저에 저장되는데,
             * 2026-12-01 까지 방문한 브라우저에는 "/ → /home" 이 하루 동안 남아 있다.
             * 여기서 "/home → /" 을 주면 그 브라우저는 두 주소 사이를 끝없이 오간다.
             * "/?from=home" 은 저장된 것과 다른 주소라 서버까지 와서 홈을 받는다.
             * 홈은 열린 뒤 주소에서 이 꼬리표를 지운다(pages/home 의 useEffect).
             * 대표 주소는 꼬리표와 무관하게 "/" 다(constants/seo.ts 의 canonicalOf).
             */
            { source: "/home", destination: "/?from=home", permanent: true },
            ...gone.map(([source, destination]) => ({
                source,
                destination,
                permanent: true,
            })),
            ...legacyTabs.map(([source, key, destination]) => ({
                source,
                has: [{ type: "query", key: "key", value: key }],
                destination,
                permanent: true,
            })),
            /*
             * 위에 적지 않은 나머지(대소문자가 다른 변형, people 아래 것들)도
             * 404 로 남기지 않는다. 구체적인 규칙이 먼저 평가되므로 여기 걸리는 것은
             * 갈 곳이 정해지지 않은 주소뿐이다.
             */
            {
                source: "/people/components/:path*",
                destination: "/people",
                permanent: true,
            },
            {
                source: "/about/components/:path*",
                destination: "/about",
                permanent: true,
            },
            {
                source: "/activities/components/:path*",
                destination: "/activities",
                permanent: true,
            },
        ];
    },
    async rewrites() {
        /*
         * /demoday 와 그 아래 전부(화면, 이미지, 스크립트)를 데모데이 사이트로 넘긴다.
         * 그쪽은 basePath 가 /demoday 라서 자기 파일도 전부 /demoday 아래에서 찾는다.
         *
         * 이 앱에 같은 주소의 화면은 없다. /api/demoday, /members/demoday,
         * /activities/demoday 는 /demoday 로 시작하지 않으므로 걸리지 않는다.
         */
        return [
            { source: "/demoday", destination: `${DEMODAY_ORIGIN}/demoday` },
            {
                source: "/demoday/:path*",
                destination: `${DEMODAY_ORIGIN}/demoday/:path*`,
            },
        ];
    },
    async headers() {
        return [
            {
                source: "/_next/static/:path*",
                headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
            /*
             * "/" 에 붙어 있던 Cache-Control(max-age=86400)은 뺐다. "/" 가 /home 으로
             * 넘기는 응답이던 때의 설정이다. 이제 "/" 는 홈 화면 자체라서, 하루 동안
             * 저장되면 다음 배포 뒤에도 옛 HTML 이 뜨고 그 HTML 이 가리키는 스크립트는
             * 이미 없다. 기본값(매번 서버에 확인)에 맡긴다.
             */
        ];
    },
};

module.exports = nextConfig;
