/** @type {import('next-sitemap').IConfig} */
module.exports = {
    siteUrl: "https://www.next-ku.com", // 실제 도메인
    generateRobotsTxt: true, // robots.txt 자동 생성
    sitemapSize: 5000, // 한 개의 sitemap 파일에 들어갈 최대 URL 수 (기본값: 5000)
    changefreq: "daily", // 검색 엔진에 URL 변경 빈도 알림
    priority: 0.7, // 기본 우선순위 (홈페이지는 자동으로 1.0으로 설정됨)
    // 로그인해야 볼 수 있는 화면은 색인 대상이 아니다. 각 페이지의 noindex 와
    // 짝을 맞춰 sitemap 에서도 뺀다.
    // /home 은 / 로 넘어가는 옛 주소, 나머지는 검색으로 들어올 화면이 아니다.
    exclude: [
        "/login",
        "/members",
        "/members/*",
        "/admin",
        "/reset-password",
        "/home",
        "/404",
    ],
    // /demoday 는 이 앱의 화면이 아니라 넘김 규칙(next.config.js)으로 열리는
    // 데모데이 사이트다. pages/ 에 없어 자동으로 잡히지 않으므로 직접 넣는다.
    additionalPaths: async (config) => [
        await config.transform(config, "/demoday"),
    ],
    robotsTxtOptions: {
        policies: [
            { userAgent: "*", allow: "/" },
            { userAgent: "*", disallow: ["/login", "/members", "/admin"] },
        ],
    },
};
