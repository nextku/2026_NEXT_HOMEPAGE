import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { URLS, isHomePath } from "constants/urls";
import { SECTIONS, tabHref } from "constants/sections";
import { useScrollLock } from "lib/useScrollLock";
import * as S from "styles/components/header/style";
import LogoImg from "public/assets/logo.png";
import BlackLogoImg from "public/assets/blackLogo.png";
import { useMediaQuery } from "react-responsive";
import "antd/dist/reset.css";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
const Links = [
  { name: "HOME", path: URLS.HOME },
  { name: "ABOUT US", path: URLS.ABOUT_US },
  { name: "ACTIVITIES", path: URLS.ACTIVITIES },
  { name: "PEOPLE", path: URLS.PEOPLE },
  { name: "JOIN US", path: URLS.JOIN_US },
  // 로그인이 필요한 유일한 항목이라 데스크톱에서는 아이콘으로 구분한다.
  { name: "MEMBERS", path: URLS.MEMBERS, icon: true },
];
const NavBar = () => {
  const router = useRouter();
  const pathname = router.pathname;
  /*
   * 탭이 있는 페이지의 pathname 은 "/about/[[...tab]]" 처럼 나온다. 메뉴의 주소
   * ("/about")와 그대로 비교하면 하위 탭 어디에서도 메뉴에 표시가 붙지 않는다.
   * 첫 마디만 떼어 비교한다.
   */
  const top = `/${pathname.split("/")[1] ?? ""}`;
  const isCurrent = (path: string) =>
    path === URLS.HOME ? isHomePath(pathname) : top === path;
  const [isOpen, setIsOpen] = useState(false);
  // 전체 화면 메뉴도 모달이다. 열려 있는 동안 뒤 페이지는 움직이지 않는다.
  useScrollLock(isOpen);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [fullscreen, setFullscreen] = useState<number>();
  const [subMenu, setSubMenu] = useState("");
  const logoSrc =
    isHomePath(pathname) || pathname === URLS.JOIN_US ? LogoImg : BlackLogoImg;
  const updateScroll = () => {
    setScrollPosition(window.scrollY || document.documentElement.scrollTop);
  };
  const isMobile = useMediaQuery({
    query: "(max-width:820px)",
  });

  useEffect(() => {
    setFullscreen(window.innerHeight);
    window.addEventListener("scroll", updateScroll);
  }, []);
  const sidebar = {
    open: {
      x: 0,
      transition: {
        type: "spring",
        stiffness: 400,
        damping: 40,
      },
    },
    closed: {
      x: "-100%",
      transition: {
        // delay: 0.4,
        type: "spring",
        stiffness: 600,
        damping: 40,
      },
    },
  };
  /*
   * 좁은 화면용 메뉴는 브라우저에서 화면 높이를 잰 뒤(fullscreen)에만 그린다.
   * 그 전까지는 서버가 그린 것과 똑같이 아래의 넓은 화면용 메뉴를 그린다.
   * 서버와 브라우저의 첫 그림이 다르면 hydration 이 어긋난다.
   */
  if (isMobile && fullscreen) {
    return (
      <>
        {fullscreen && (
          <>
            <S.Container isOpen={isOpen}>
              <S.Header>
                <Image
                  src={LogoImg}
                  alt="NEXT 로고"
                  width={80}
                  height={25}
                  priority
                  onClick={() => router.push(URLS.HOME)}
                  style={{ cursor: "pointer" }}
                />
                <S.HamburgerContainer
                  onClick={() => {
                    setIsOpen((prev) => !prev);
                  }}
                  click={isOpen}
                  isWhite={isHomePath(pathname)}
                >
                  <span></span>
                  <span></span>
                  <span></span>
                </S.HamburgerContainer>
              </S.Header>
              {/*
                transform 이 걸린 조상은 position: fixed 의 기준점이 된다.
                그래서 안쪽에서 fixed + top:0 을 줘도 이 nav 위치(헤더 아래)에서 시작했다.
                화면 고정은 여기서 하고 안쪽은 이 박스를 채우기만 한다.
              */}
              <motion.nav
                animate={isOpen ? "open" : "closed"}
                variants={sidebar}
                initial={false}
                style={{ position: "fixed", inset: 0, zIndex: 80 }}
              >
                <S.MenuContainer isOpen={isOpen}>
                  <S.MenuWrapper>
                    {Links.map(({ name, path }) => {
                      // 하위 탭이 있는 메뉴는 누르면 탭 목록이 펼쳐진다.
                      const section = SECTIONS.find((s) => s.base === path);

                      return (
                        <React.Fragment key={name}>
                          <S.Menu
                            onClick={() => {
                              if (section) {
                                setSubMenu(subMenu === path ? "" : path);
                              } else {
                                router.push(path);
                                setSubMenu("");
                                setIsOpen((prev) => !prev);
                              }
                            }}
                            selected={isCurrent(path)}
                          >
                            {name}
                          </S.Menu>
                          {section && (
                            <AnimatePresence>
                              {subMenu === path && (
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: "auto" }}
                                  exit={{
                                    height: 0,
                                    transition: { delay: 0.5 },
                                  }}
                                >
                                  <S.SubMenuContainer
                                    id={path}
                                    subMenu={subMenu}
                                  >
                                    <motion.div
                                      initial={{ opacity: 0 }}
                                      animate={{ opacity: 1 }}
                                      exit={{ opacity: 0 }}
                                    >
                                      {/*
                                        탭 목록은 constants/sections.ts 에서 온다.
                                        전에는 여기에 네 개씩 따로 적어 두어서 새로
                                        생긴 탭(FAQ, Why NEXT, Archive)이 빠져 있었고,
                                        주소도 옛 쿼리(?key=N)였다.
                                      */}
                                      {section.tabs.map((tab) => (
                                        <Link
                                          key={tab.slug}
                                          href={tabHref(section, tab.slug)}
                                          passHref
                                          legacyBehavior
                                        >
                                          <S.SubMenu
                                            as="a"
                                            onClick={() => setIsOpen(false)}
                                          >
                                            {tab.label}
                                          </S.SubMenu>
                                        </Link>
                                      ))}
                                    </motion.div>
                                  </S.SubMenuContainer>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </S.MenuWrapper>
                  <S.NoticeContainer>
                    <S.NoticeSocials>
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
                    </S.NoticeSocials>
                    <p>
                      <a href="mailto:nextku.contact@gmail.com">
                        nextku.contact@gmail.com
                      </a>
                    </p>
                    <p>
                      Korea University, Anam-dong, Seongbuk-gu, Seoul, South
                      Korea
                    </p>
                    <p>Ⓒ NEXT</p>
                  </S.NoticeContainer>
                </S.MenuContainer>
              </motion.nav>
            </S.Container>

            {/* <S.HeaderWhiteSpace /> */}
          </>
        )}
      </>
    );
  }
  /*
   * 넓은 화면용 메뉴. 서버에서도 그려서 메뉴가 HTML 에 <a href> 로 들어간다.
   * 검색엔진은 클릭 이벤트를 따라가지 못하고 링크만 따라간다.
   */
  return (
    <>
      {
        <S.NavBarContainer
          scroll={scrollPosition > 60 ? true : false}
          // scroll={scrollPosition > fullscreen * 0.2 ? true : false}
          pathname={pathname}
        >
          <Link
            href={URLS.HOME}
            aria-label="NEXT 홈"
            style={{ display: "flex" }}
          >
            <Image
              src={logoSrc}
              alt="NEXT 로고"
              width={120}
              height={30}
              priority
            />
          </Link>
          <S.NavLinkWrapper>
            {Links.map(({ name, path, icon }) =>
              icon ? (
                <S.NavIcon
                  key={name}
                  type="button"
                  aria-label="학회원 로그인"
                  title="학회원"
                  isWhite={isHomePath(pathname) || pathname === URLS.JOIN_US}
                  selected={isCurrent(path)}
                  onClick={() => router.push(path)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8.2" r="3.6" />
                    <path d="M4.8 19.6c1.3-3.3 3.9-5 7.2-5s5.9 1.7 7.2 5" />
                  </svg>
                </S.NavIcon>
              ) : (
                <Link href={path} key={name} passHref legacyBehavior>
                  <S.StyledNav
                    as="a"
                    isWhite={isHomePath(pathname) || pathname === URLS.JOIN_US}
                    selected={isCurrent(path)}
                    key={name}
                  >
                    {name}
                  </S.StyledNav>
                </Link>
              ),
            )}
          </S.NavLinkWrapper>
        </S.NavBarContainer>
      }
    </>
  );
};

export default NavBar;
