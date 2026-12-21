import Head from "next/head";
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useMediaQuery } from "react-responsive";
import { motion } from "framer-motion";
import { useRecoilState } from "recoil";
import * as S from "styles/join/style";
import { SrOnly } from "styles/ui/srOnly";
import { joinModalOpen, isLaunched } from "constants/atoms";
import { RECRUIT_STAGES } from "constants/recruit";
import { track } from "lib/analytics";
import { useScrollLock } from "lib/useScrollLock";
import RecruitTimeline, { Stage } from "components/join/RecruitTimeline";
import LaunchScene, { LaunchSceneHandle } from "components/join/LaunchScene";

// Static Assets
import Text from "public/assets/Accelerate_Your_Potential_new.svg";
import Logo from "public/assets/new_logo(wh).svg";

const variants = {
  open: { opacity: 1 },
  closed: { opacity: 0 },
};

// 동적 로딩
const S3upload = dynamic(() => import("components/s3upload/index"), {
  ssr: false,
});
const AOS = dynamic(() => import("aos"), { ssr: false });

export default function Join() {
  const [loading, setLoading] = useState(true);
  const [launch, setLaunch] = useRecoilState(isLaunched);
  const [modalPage, setModalPage] = useState(1);
  const [modalOpen, setModalOpen] = useRecoilState(joinModalOpen);
  // 모달이 떠 있는 동안 뒤 페이지는 움직이지 않는다.
  useScrollLock(modalOpen);
  const [accept, setAccept] = useState(false);
  /*
   * 동의를 안 한 채로 지원하기를 눌렀는가.
   *
   * 예전에는 버튼에 disabled 를 걸어두었다. 그러면 눌러도 클릭 자체가 생기지
   * 않아 화면이 아무 반응도 하지 않고, 지원자는 고장으로 받아들인다. 눌리게
   * 두고, 대신 왜 안 되는지를 그 자리에서 알린다.
   */
  const [needsAccept, setNeedsAccept] = useState(false);
  // 알린 뒤 그 자리로 초점을 옮긴다. 눈으로 못 본 사람도 다음 탭에서 만난다.
  const acceptRef = useRef<HTMLInputElement>(null);
  /* 배경 장면(별, 지구, 로켓). 버튼과 로켓 어느 쪽을 눌러도 같은 발사가 시작된다. */
  const sceneRef = useRef<LaunchSceneHandle>(null);
  /* 발사 때 로켓과 함께 밀려나는 제목 묶음 */
  const copyRef = useRef<HTMLDivElement>(null);

  /*
   * 화면 폭은 브라우저에서만 알 수 있다. 서버가 그린 것과 브라우저의 첫 그림이
   * 같아야 하므로 처음에는 넓은 화면으로 그리고, 화면에 붙은 뒤(loading 이
   * 풀린 뒤) 실제 폭을 반영한다. 그 사이 한 프레임은 아래에서 가려 둔다.
   */
  const matchesMobile = useMediaQuery({ maxWidth: 1000 });
  const isMobile = !loading && matchesMobile;

  const config = {
    autoRotate: 1,
    autoLoad: true,
    showControls: false,
    mouseZoom: false,
    uiText: {
      loadingLabel: "NEXT를 향해 비행중...",
      bylineLabel: "",
      iOS8WebGLError: "",
      genericWebGLError: "",
      textureSizeError: "",
    },
  };

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const startApplicationTime = new Date("2026-08-03T00:00:00");
  const endApplicationTime = new Date("2026-08-15T23:59:59");

  let buttonText = "지원하기";
  let disabled = false;

  if (currentTime < startApplicationTime) {
    buttonText = "아직 모집 기간이 아닙니다";
  } else if (currentTime > endApplicationTime) {
    buttonText = "모집 기간이 종료되었습니다";
  }
  useEffect(() => {
    import("aos").then((AOS) => {
      AOS.default.init({ duration: 1000, once: true });
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      setLaunch(false);
      setModalOpen(false);
    };
  }, []);

  useEffect(() => {
    return () => {
      setModalPage(1);
    };
  }, [modalOpen]);

  // TODO: Change download & apply link
  return (
    <div>
      <Head>
        <title>지원 안내 | 고려대 소프트웨어 창업학회 NEXT</title>
        <meta
          key="description"
          name="description"
          content="고려대학교 소프트웨어 창업학회 NEXT 지원 안내. 고려대 학부생·대학원생·졸업생 누구나, 전공과 개발 경험에 상관없이 지원할 수 있습니다. 모집 일정과 선발 절차, 학회비를 안내합니다."
        />
        <meta
          key="og:title"
          property="og:title"
          content="지원 안내 | 고려대 소프트웨어 창업학회 NEXT"
        />
        <link rel="icon" href="/favicon.svg" />
      </Head>
      {/*
        전에는 화면에 붙기 전까지 아무것도 그리지 않아 서버가 보낸 HTML 이 비어
        있었다. 모집 일정과 학회비 같은 안내가 검색에 잡히지 않는 이유였다.
        이제 서버에서도 그리고, 폭이 반영되기 전 한 프레임만 보이지 않게 둔다.
      */}
      {
        <S.Container style={loading ? { visibility: "hidden" } : undefined}>
          <SrOnly as="h1">고려대 소프트웨어 창업학회 NEXT 지원 안내</SrOnly>
          {/*
            지원 전에는 모집 안내를, 지원을 마친 뒤에는 감사 인사를 보여준다.
            key 를 바꿔 주면 줄이 올라오는 연출이 인사에서도 다시 돈다.
          */}
          <S.Copy ref={copyRef} key={launch ? "thanks" : "recruit"}>
            {!launch && (
              <>
                <S.CopyTagline $order={0}>
                  <Image
                    src={Text}
                    alt="Accelerate Your Potential"
                    width={Text.width / 2}
                    height={Text.height / 2}
                  />
                </S.CopyTagline>
                <S.CopyLogo $order={1}>
                  <Image
                    src={Logo}
                    alt="NEXT"
                    width={Logo.width / 2}
                    height={Logo.height / 2}
                  />
                </S.CopyLogo>
                <S.CopyLine $order={2}>
                  <S.CopySchool>고려대학교 소프트웨어 창업학회</S.CopySchool>
                </S.CopyLine>
                <S.CopyLine $order={3}>
                  <S.CopyTitle>15기 모집</S.CopyTitle>
                </S.CopyLine>
                <S.CopyAction $order={4}>
                  <S.OpenButton
                    type="button"
                    onClick={() => sceneRef.current?.trigger()}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse")
                        sceneRef.current?.setHover(true);
                    }}
                    onPointerLeave={() => sceneRef.current?.setHover(false)}
                  >
                    지원 안내 보기
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M7 17L17 7M8 7h9v9" />
                    </svg>
                  </S.OpenButton>
                </S.CopyAction>
              </>
            )}
            {launch && (
              <>
                <S.CopyLine $order={0}>
                  <S.CopyTitle>지원해주셔서 감사합니다</S.CopyTitle>
                </S.CopyLine>
                <S.CopyLine $order={1}>
                  <S.CopyThanks>
                    NEXT에서 세상을 바꿔나갈 여러분의 도전을 응원합니다!
                  </S.CopyThanks>
                </S.CopyLine>
              </>
            )}
          </S.Copy>
          {/* 배경 가림막. 눌러도 닫힌다. */}
          <S.Scrim
            $open={modalOpen}
            aria-hidden="true"
            onClick={() => setModalOpen(false)}
          />
          <motion.div
            animate={modalOpen ? "open" : "closed"}
            variants={variants}
            style={{ zIndex: "1001", opacity: "0" }}
          >
            <S.ModalContainer infoOpen={modalOpen}>
              <S.ModalHeader>
                {/* 열릴 때 여기에 포커스를 줘야 본문이 항상 맨 위에서 시작한다 (WAI-ARIA) */}
                <h2 id="join-info-title" tabIndex={-1}>
                  15기 지원 안내
                </h2>
                <S.CloseBtnWrapper>
                  <button
                    type="button"
                    aria-label="지원 안내 닫기"
                    onClick={() => setModalOpen(false)}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </S.CloseBtnWrapper>
              </S.ModalHeader>
              <S.ModalContentWrapper>
                <S.ScrollProgress aria-hidden="true" />
                {modalPage == 1 && (
                  <S.InfoModal>
                    <S.InfoSection>
                      <h3>지원 방식</h3>
                      <ol>
                        <li>
                          아래{" "}
                          <S.NoteChipGhost>
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
                            </svg>
                            지원서 다운로드
                          </S.NoteChipGhost>{" "}
                          버튼을 클릭한 후 지원서 양식 다운로드
                        </li>
                        <li>서류 접수 기간 내에 지원서 작성</li>
                        <li>
                          아래{" "}
                          <S.NoteChip>
                            지원하기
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
                          </S.NoteChip>{" "}
                          버튼을 클릭하여 지원서 업로드
                        </li>
                        <li>
                          모든 문항별 글자수는 공백을 포함한 글자수를 기준으로
                          합니다.
                        </li>
                        <li>제출한 지원서는 수정할 수 없습니다.</li>
                      </ol>
                      <S.Note>
                        [지원하기] 버튼은 지원 기간 중에만 확인 가능합니다.
                      </S.Note>
                    </S.InfoSection>

                    <S.InfoSection>
                      <h3>리크루팅 일정</h3>
                      <RecruitTimeline
                        stages={RECRUIT_STAGES}
                        now={currentTime}
                      />
                    </S.InfoSection>

                    <S.InfoSection>
                      <h3>수료 기준</h3>
                      <p>
                        학회에서 OT부터 겨울방학 기간 동안 진행하는 모든 세션 및
                        행사는 필참입니다. 불성실하게 참여하는 경우 수료에
                        제한이 생길 수 있음을 알려드립니다.
                      </p>
                    </S.InfoSection>

                    <S.InfoSection>
                      <h3>면접 촬영 및 개인정보 수집 안내</h3>
                      <p>
                        면접 평가는 모두 <b>대면</b>으로 이뤄집니다. 원활한
                        스케줄 조정을 위하여 8월 22일(토), 23일(일) 중 가능한
                        시간대를 꼭 구글폼에 체크해 주시면 감사하겠습니다.
                      </p>
                      <p>
                        공정한 면접 평가를 위해 면접 내용을 촬영 및 수집할
                        예정입니다. 촬영한 면접영상 및 개인정보는 선발과정에서만
                        활용되며, 리크루팅 이후 즉시 폐기될 예정입니다.
                      </p>
                    </S.InfoSection>

                    <S.InfoSection>
                      <h3>학회비 안내</h3>
                      <p>
                        원활한 학회 운영을 위해 학회비를 걷어 운영하고 있습니다.
                        새로 들어오시는 학회원들은 <b>10만원</b>의 학회비를
                        납부하고, 해당 금액은 학회 운영을 위해서만 사용될
                        예정입니다.
                      </p>
                      <p>
                        학회원들은 모든 회계 정산 내용을 활동 종료 이후 학회
                        노션 페이지에서 확인하실 수 있습니다.
                      </p>
                    </S.InfoSection>

                    <S.InfoSection>
                      <h3>학회비 환불 규정</h3>
                      <p>
                        NEXT는 등록 여부 확인 과정에서 등록 의사를 최종적으로
                        밝힌 시점부터 해당 기수의 정식 학회원으로 등록됩니다.
                      </p>
                      <p>
                        개인 사정으로 활동을 취소하는 경우, <b>OT 진행 전</b>에
                        탈퇴 의사를 밝힌 경우에 한하여 학회비 전액 환불이
                        가능합니다.
                      </p>
                      <p>
                        OT 이후에는 해당 기수의 활동이 시작된 것으로 간주하며,
                        개인 사정에 의한 중도 탈퇴 시 학회비는 원칙적으로
                        환불되지 않습니다.
                      </p>
                    </S.InfoSection>

                    <S.InfoSection>
                      <h3>오리엔테이션 필참</h3>
                      <p>
                        최종 합격 이후 <b>8월 29일(토)</b>에 진행되는 OT는 필수
                        참여입니다. 원활한 학회 운영을 위해, OT 일정을 고려하여
                        개인 일정을 조정해주시면 감사하겠습니다.
                      </p>
                    </S.InfoSection>
                  </S.InfoModal>
                )}
                {modalPage == 2 && <S3upload />}
              </S.ModalContentWrapper>
              {modalPage == 1 && (
                <S.ModalFooter>
                  <S.CheckContainer $nudge={needsAccept}>
                    <input
                      checked={accept}
                      type="checkbox"
                      id="acceptCheck"
                      ref={acceptRef}
                      onChange={() => {
                        setAccept((prev) => !prev);
                        setNeedsAccept(false);
                      }}
                    />
                    <label htmlFor="acceptCheck">
                      위 안내사항을 확인했으며, 이에 동의합니다.
                    </label>
                  </S.CheckContainer>

                  <S.NextBtnWrapper isMobile={isMobile} accepted={accept}>
                    <button
                      type="button"
                      onClick={() => {
                        track("download_click", { path: "/join" });
                        location.href =
                          "https://docs.google.com/document/d/1jHm_GrZzElCt47xJIP5HQJVuElVaWb_G/export?format=docx";
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
                      </svg>
                      지원서 다운로드
                    </button>
                    <button
                      type="button"
                      /*
                        모집 기간이 아닐 때만 정말로 잠근다. 그것은 지원자가
                        어떻게 할 수 없는 일이라 설명할 것도 없다.

                        동의 전은 다르다. 지원자가 지금 풀 수 있는 조건이므로
                        누를 수 있게 두고 어디를 눌러야 하는지 알린다. 화면에는
                        같은 모양이지만 보조기기에는 aria-disabled 로 알린다.
                      */
                      disabled={disabled}
                      aria-disabled={!accept}
                      onClick={() => {
                        if (!accept) {
                          setNeedsAccept(true);
                          acceptRef.current?.focus();
                          return;
                        }
                        if (
                          currentTime >= startApplicationTime &&
                          currentTime <= endApplicationTime
                        ) {
                          track("apply_click", { path: "/join" });
                          window.open(
                            "https://docs.google.com/forms/d/e/1FAIpQLScTXBOecHQlOOjlWGaiQNfBbcmAq0h-uEIjgZ_t4P8ReWbc8g/viewform?usp=header",
                            "_blank",
                          );
                        }
                      }}
                    >
                      {buttonText}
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
                    </button>
                  </S.NextBtnWrapper>
                  {/*
                    버튼이 왜 안 눌리는지 말해주지 않으면 지원자는 고장으로 받아들인다.
                    단 조건부로 DOM 에서 빼면 모달 높이가 줄고, 모달이 가운데 정렬이라
                    체크하는 순간 화면이 위로 튄다. 자리는 항상 잡아두고 보이기만 바꾼다.
                  */}
                  <S.BlockedReason
                    aria-hidden={accept || disabled}
                    $shown={!accept && !disabled}
                  >
                    안내사항에 동의하면 지원하기가 열립니다.
                  </S.BlockedReason>
                </S.ModalFooter>
              )}
            </S.ModalContainer>
          </motion.div>
          <LaunchScene
            ref={sceneRef}
            copyRef={copyRef}
            open={modalOpen}
            launched={launch}
            onOpen={() => setModalOpen(true)}
          />
        </S.Container>
      }
    </div>
  );
}
