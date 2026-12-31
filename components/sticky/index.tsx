import React, { useEffect } from "react";
import AOS from "aos";
import Image from "next/image";
import Link from "next/link";
import "aos/dist/aos.css";
import * as S from "styles/components/sticky/style";
import { useMediaQuery } from "react-responsive";
// import homecoming from "public/assets/homecoming.jpg";
import Demoday from "public/images/activities/demoday/demoday-2.jpg";
import { Fade } from "react-awesome-reveal";
import Slick from "components/slick/index";
// 밝은 면으로 바뀌어 흰 로고는 배경에 묻힌다. 검정 버전을 쓴다.
import Logo from "public/assets/new_logo(bl).svg";
export default function Sticky() {
    const isDesktop = useMediaQuery({ minDeviceWidth: 820 });
    const isMobile = useMediaQuery({ maxWidth: 820 });

    useEffect(() => {
        AOS.init();
    });

    return (
        <S.StickyContainer>
            <S.StickyContent isMobile={isMobile}>
                <S.TextWrapper isMobile={isMobile}>
                    <span>
                        <b data-aos="fade-up">Our Vision</b>
                    </span>
                    <p style={{ fontWeight: "700" }}>
                        <span data-aos="fade">
                            <big style={{ fontSize: "4.7rem", fontWeight: "900" }}>우리는 믿습니다.</big>
                        </span>
                        <br />
                        <span data-aos="fade" style={{ fontWeight: "500" }}>
                            10년 안에 이곳에서 <b style={{ color: "#17150f", fontWeight: "900" }}>유니콘</b> 🦄이 탄생할
                            것이라고.
                        </span>
                    </p>
                    <p>
                        <span data-aos="fade">
                            이곳
                            <S.NextInlineLogo src={Logo.src} width="100px" />
                            에서는
                        </span>
                        <br />
                        <span data-aos="fade">
                            다양한 스타트업이 만들어졌으며, IT 업계 전반에 많은 Alumni들이 진출해 있습니다.
                        </span>
                    </p>
                    {/*
                      아래 로고는 그림이라 검색엔진과 AI 검색이 회사 이름을 잘 읽지 못한다.
                      대표적인 회사는 글자로도 적는다. 기수가 확인된 알럼나이의 회사만 쓴다.
                    */}
                    <p>
                        <span data-aos="fade">
                            Sume, 지디벤처스(ZDVC), 조코딩, 천명, 바카티오, 스페이스점프, 테르밋, 어보브테크는 NEXT
                            알럼나이가 창업했거나 초기부터 함께한 회사입니다.
                        </span>
                    </p>
                </S.TextWrapper>
                <Slick></Slick>
                <div
                    style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "flex-end",
                        marginTop: "6rem",
                    }}
                >
                    {/* 누르는 동작만 있던 것을 실제 링크로. 검색엔진은 링크만 따라간다. */}
                    <Link href="/people" passHref legacyBehavior>
                        <S.MoreBtn as="a" isMobile={isMobile}>
                            + More Info
                        </S.MoreBtn>
                    </Link>
                </div>
            </S.StickyContent>
            <S.Sticky isMobile={isMobile}>
                <Image src={Demoday} alt="2026 Demoday" width={600} height={400} priority fetchPriority="high" />
            </S.Sticky>
        </S.StickyContainer>
    );
}
