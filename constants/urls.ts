export const URLS = {
  LANDING: "/",
  // 홈은 도메인 루트다. /home 은 여기로 넘긴다(next.config.js).
  HOME: "/",
  ABOUT_US: "/about",
  ACTIVITIES: "/activities",
  PEOPLE: "/people",
  JOIN_US: "/join",
  MEMBERS: "/members",
};

/** 홈 화면인가. 옛 주소 /home 도 같은 화면을 보여주므로 둘 다 홈이다. */
export const isHomePath = (pathname: string) =>
  pathname === "/" || pathname === "/home";
