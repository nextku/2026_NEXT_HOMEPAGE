import styled, { css, keyframes } from "styled-components";
import { THEME } from "styles/theme";
export const color = keyframes`
0%{
  filter: grayscale(1)
}
100%{
  filter: grayscale(0)
}
`;
export const fadeIn = keyframes`
0%{
  opacity: 0;
}
100%{
  opacity: 1;
}
`;

const popupIn = keyframes`
0% {
  opacity: 0;
  transform: translateY(24px) scale(0.96);
}
100% {
  opacity: 1;
  transform: translateY(0) scale(1);
}
`;

const rocketFloat = keyframes`
0%, 100% { transform: translateY(0) rotate(7deg); }
50% { transform: translateY(-12px) rotate(4deg); }
`;

export const RecruitPopupBackdrop = styled.div`
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  z-index: 1000001;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(8px);
`;

export const RecruitPopup = styled.div`
  position: relative;
  /*
   * Keep the 720:430 artwork inside both viewport axes. The vh term is the
   * available height (minus the backdrop padding) converted to that ratio.
   */
  width: min(92vw, calc(100vw - 4rem), calc(167.4419vh - 6.6977rem), 720px);
  aspect-ratio: 720 / 430;
  flex: 0 0 auto;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 28px;
  color: ${THEME.WHITE};
  background:
    radial-gradient(
      circle at 84% 22%,
      rgba(255, 106, 0, 0.25),
      transparent 32%
    ),
    linear-gradient(145deg, #202020 0%, #090909 58%, #000 100%);
  box-shadow:
    0 30px 90px rgba(0, 0, 0, 0.55),
    0 0 45px rgba(255, 106, 0, 0.08);
  animation: ${popupIn} 0.45s ease-out both;

  &,
  & * {
    box-sizing: border-box;
  }

  @supports (height: 100dvh) {
    width: min(92vw, calc(100vw - 4rem), calc(167.4419dvh - 6.6977rem), 720px);
  }

  &::before,
  &::after {
    content: "";
    position: absolute;
    width: 3px;
    height: 3px;
    border-radius: 50%;
    /* 고정 px 좌표라 카드 크기가 바뀌어도 안 따라가고, 12개가 너무 또렷해
       배경이 산만했다. 개수를 줄이고 농도를 크게 낮춘다. */
    background: rgba(255, 255, 255, 0.18);
    box-shadow:
      162px 8px rgba(255, 255, 255, 0.14),
      410px 22px rgba(255, 255, 255, 0.1),
      635px 34px rgba(255, 255, 255, 0.12);
  }

  &::before {
    top: 24px;
    left: 18px;
  }
  &::after {
    bottom: 54px;
    left: 96px;
    opacity: 0.35;
  }

  /* 모바일: 720:430 고정 비율을 풀고 내용 높이에 맞춘다.
     비율을 유지한 채 폭만 줄이면 글자와 여백이 통째로 축소돼
     '데스크톱 화면을 작게 넣은' 느낌이 된다. */
  @media (max-width: 640px) {
    width: min(100%, calc(100vw - 2.4rem));
    aspect-ratio: auto;
    border-radius: 18px;
  }
`;

export const RecruitPopupCanvas = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  container-type: inline-size;

  /* 모바일에서는 로켓을 절대배치에서 빼내 본문 위로 올린다.
     같은 요소를 재배치하는 것이 '작게 줄이는' 것과의 차이다. */
  @media (max-width: 640px) {
    height: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
`;

export const RecruitPopupGlow = styled.div`
  position: absolute;
  right: -12.5%;
  bottom: -37.2%;
  width: 59.7%;
  aspect-ratio: 1 / 1;
  flex-shrink: 0;
  border: 1px solid rgba(255, 106, 0, 0.28);
  border-radius: 50%;
  box-shadow: inset 0 0 11.11cqw rgba(255, 106, 0, 0.13);
`;

export const RecruitPopupClose = styled.button`
  position: absolute;
  top: 4.65%;
  right: 2.78%;
  z-index: 3;
  width: 5.56%;
  aspect-ratio: 1 / 1;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 50%;
  color: #fff;
  background: rgba(0, 0, 0, 0.25);
  font-size: 3.61cqw;
  line-height: 1;
  cursor: pointer;
  transition:
    background 0.2s,
    transform 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    transform: rotate(8deg);
  }
  &:focus-visible {
    outline: 2px solid ${THEME.ORANGE};
    outline-offset: 3px;
  }
`;

export const RecruitPopupContent = styled.div`
  position: relative;
  z-index: 2;
  /* 워드마크가 글자 'NEXT' 보다 넓어 헤드라인이 3줄로 늘어났고,
     카드 높이가 720:430 으로 고정이라 늘어난 줄이 아래 여백을 먹었다.
     본문 폭을 넓히고 글자를 조금 줄여 2줄로 되돌린다.

     위아래 여백은 고정값으로 주지 않는다. 문구가 한 줄만 늘어도 다시 어긋난다.
     내용 덩어리를 세로 중앙에 두면 위아래가 항상 같아진다. */
  width: 72%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  /* flex 자식은 기본으로 가로로 늘어난다. 버튼이 본문 폭을 통째로
     차지하지 않도록 내용 크기만큼만 잡는다. */
  align-items: flex-start;
  padding: 6cqw 0 6cqw 7.78cqw;

  /* 모바일: 폭을 다 쓰고 크기는 cqw 가 아니라 px 로 고정한다.
     cqw 를 그대로 두면 카드가 좁아질 때 글자까지 같이 작아진다. */
  @media (max-width: 640px) {
    width: 100%;
    height: auto;
    display: block;
    padding: 20px 20px 24px;
  }

  & h2 {
    margin: 2.5cqw 0 3.89cqw;
    font-family:
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Apple SD Gothic Neo",
      "Malgun Gothic",
      sans-serif;
    font-size: 5.2cqw;
    font-weight: 700;
    line-height: 1.34;
    letter-spacing: -0.04em;
    word-break: keep-all;
  }

  & h2 strong {
    color: ${THEME.ORANGE};
  }

  @media (max-width: 640px) {
    & h2 {
      margin: 10px 0 16px;
      font-size: clamp(21px, 6.2vw, 27px);
      line-height: 1.34;
    }
  }
`;

export const RecruitPopupEyebrow = styled.p`
  /* 이전: 오렌지 + 자간 0.16em + 1.88cqw(390px 폰에서 6.7px).
     작고 자간 넓은 컬러 라벨은 어디서나 보이는 흔한 패턴이라 눈에 띄게 인위적이다.
     색을 빼고 자간을 되돌리고 읽히는 크기로 고정한다. */
  margin: 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: clamp(13px, 1.6cqw, 16px);
  font-weight: 500;
  letter-spacing: -0.02em;

  @media (max-width: 640px) {
    font-size: 13px;
  }
`;

/**
 * 팝업 헤드라인 안에 들어가는 워드마크.
 *
 * 기존에는 "NEXT" 를 오렌지 텍스트로만 썼는데, 실제 로고를 넣으면 X 자리의
 * 로켓까지 살아나 브랜드가 정확해진다.
 *
 * 크기를 px 로 고정하면 데스크톱(cqw)과 모바일(clamp)에서 글자와 어긋난다.
 * em 으로 잡아 주변 글자 크기를 그대로 따라가게 한다.
 */
export const RecruitPopupWordmark = styled.img`
  display: inline-block;
  /* 워드마크가 흰색이라 주변 한글과 색이 같다. 색으로 강조할 수 없으니
     한글 글자 높이보다 확실히 크게 잡아 '마크'로 읽히게 한다. */
  height: 0.95em;
  width: auto;
  /*
     파일이 도착하기 전에도 자리를 잡아둔다.

     width: auto 만 두면 로드 전 폭이 0 이라 "함께할 를 찾습니다" 로 붙었다가
     이미지가 오는 순간 문장이 옆으로 밀린다. 원본 비율을 적어두면 브라우저가
     높이만 보고 폭을 미리 계산하므로 글자가 움직이지 않는다.
  */
  aspect-ratio: 3196 / 721;
  vertical-align: baseline;
  position: relative;
  top: 0.115em;
  margin: 0 0.12em 0 0.06em;
`;

export const RecruitPopupPeriod = styled.p`
  display: flex;
  align-items: center;
  gap: 1.67cqw;
  margin: 0 0 4.44cqw;
  color: rgba(255, 255, 255, 0.82);
  font-size: 2.22cqw;

  /* 반투명 오렌지 알약 배지였다. 정보 가치는 없는데 시선만 끌고,
     어디서나 보이는 패턴이라 인위적으로 읽힌다.
     배경을 걷고 라벨은 연하게, 날짜를 주인공으로 둔다. */
  & span {
    padding: 0;
    border-radius: 0;
    background: none;
    color: rgba(255, 255, 255, 0.45);
    font-size: inherit;
    font-weight: 500;
  }

  @media (max-width: 640px) {
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 20px;
    font-size: 14px;

    & span {
      padding: 0;
      font-size: inherit;
    }
  }
`;

export const RecruitPopupButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* 라벨 15.5px 에 화살표 22px 이라 화살표가 주인공처럼 보였고,
     min-width 가 내용보다 넓어 안쪽이 헐렁했다. 내용에 맞춰 조인다. */
  gap: 1.1cqw;
  padding: 2.15cqw 3.7cqw;
  border: 0;
  border-radius: 1.67cqw;
  color: #111;

  /* 유리 질감.
     오렌지를 살짝 뚫어 뒤 카드가 배어 나오게 하고, 위에서 빛이 떨어진 것처럼
     흰 그라디언트를 얹는다. 색을 통째로 반투명하게만 두면 CTA 가 흐려지므로
     불투명도는 0.88 까지만 내리고 나머지는 하이라이트로 만든다. */
  background:
    linear-gradient(
      152deg,
      rgba(255, 255, 255, 0.42) 0%,
      rgba(255, 255, 255, 0.08) 38%,
      rgba(255, 255, 255, 0) 62%
    ),
    rgba(247, 148, 30, 0.88);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  /* 테두리 대신 안쪽 링. border 를 새로 주면 버튼 크기가 1px 씩 밀린다.
     위는 밝게, 아래는 어둡게 해서 두께가 있는 유리처럼 보이게 한다. */
  /*
     그림자에 오렌지를 섞지 않는다. 버튼 색이 주변으로 번지면 발광하는 것처럼
     보이고, 그 인상이 곧 '만들어낸 티' 로 읽힌다. 실제 물체의 그림자는 그
     물체의 색이 아니라 바닥의 어두움이다. 검정으로 아래에 떨어뜨리고,
     두께는 안쪽 링이 만든다.
  */
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    inset 0 0 0 1px rgba(255, 255, 255, 0.18),
    inset 0 -1px 0 rgba(0, 0, 0, 0.18),
    0 0.28cqw 0.7cqw rgba(0, 0, 0, 0.38),
    0 1.1cqw 2.4cqw rgba(0, 0, 0, 0.34);
  font-size: 2.15cqw;
  font-weight: 800;
  cursor: pointer;
  transition:
    transform 0.2s,
    filter 0.2s,
    box-shadow 0.2s;

  & svg {
    /* 텍스트 글리프 → 는 굵은 한글 옆에서 얇고 어색하다.
       획 두께를 글자에 맞출 수 있는 SVG 로 그린다. */
    width: 1.05em;
    height: 1.05em;
    flex: 0 0 auto;
    transition: transform 0.2s;
  }
  &:hover {
    filter: brightness(1.08);
    transform: translateY(-2px);
    /* 떠오른 만큼 아래 빛도 넓어져야 들린 것처럼 보인다. */
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.66),
      inset 0 0 0 1px rgba(255, 255, 255, 0.24),
      inset 0 -1px 0 rgba(0, 0, 0, 0.18),
      0 0.42cqw 1cqw rgba(0, 0, 0, 0.4),
      0 1.8cqw 3.4cqw rgba(0, 0, 0, 0.38);
  }
  &:hover svg {
    transform: translateX(4px);
  }
  &:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 3px;
  }

  @media (max-width: 640px) {
    width: 100%;
    min-width: 0;
    min-height: 48px; /* 손가락은 커서보다 무디다 */
    padding: 12px 20px;
    border-radius: 10px;
    font-size: 16px;
    gap: 8px;
    /* cqw 그림자는 모바일에서 컨테이너 폭을 따라 과하게 번진다. px 로 고정한다. */
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.55),
      inset 0 0 0 1px rgba(255, 255, 255, 0.18),
      inset 0 -1px 0 rgba(0, 0, 0, 0.18),
      0 2px 5px rgba(0, 0, 0, 0.38),
      0 8px 20px rgba(0, 0, 0, 0.34);

    & svg {
      width: 18px;
      height: 18px;
    }
  }
`;

export const RecruitPopupRocket = styled.div`
  position: absolute;
  z-index: 1;
  right: 6.25%;
  bottom: 9.8%;
  width: 20.1%;
  height: 58%;
  filter: drop-shadow(0 2.5cqw 3.06cqw rgba(255, 106, 0, 0.28));
  animation: ${rocketFloat} 3.2s ease-in-out infinite;

  & > span {
    position: relative !important;
    display: block !important;
    width: 100% !important;
    height: 100% !important;
  }

  & img {
    object-fit: contain;
  }

  /* 모바일: 절대배치를 풀고 본문 위 정중앙으로 올린다 */
  @media (max-width: 640px) {
    position: static;
    order: -1;
    width: 96px;
    height: 116px;
    margin: 22px auto 0;
    filter: drop-shadow(0 12px 20px rgba(255, 106, 0, 0.3));
  }
`;

/**
 * 홈 전체를 감싸는 껍데기.
 *
 * 본문은 마운트 뒤에야 그려지므로 그 전에는 푸터만 남는다. 세로 flex 로 두고
 * 아래로 밀어 두면 그 사이에도 검은 화면 아래에 푸터가 있는 모습이 되어,
 * 흰 바탕에 푸터만 떠 있는 상태를 피한다. 본문이 그려지면 100vh 를 넘기므로
 * 정렬은 저절로 무의미해진다.
 */
export const PageShell = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 100dvh;
  background-color: #000;
`;

/**
 * 본문이 그려지기 전에 잠깐 보이는 자리.
 *
 * 두 가지 일을 한다. 사용자에게는 검은 화면 대신 학회 이름이 보이고,
 * 자바스크립트를 실행하지 않는 크롤러에게는 이 페이지가 무엇인지 알려준다.
 * 아래 본문(Section1)에 있는 문장과 같은 내용이라 서로 어긋나지 않는다.
 *
 * 구글 OAuth 심사가 "홈페이지에 앱의 목적 설명이 없다" 로 본 것이 이 지점이다.
 * 설명은 있었지만 마운트 뒤에야 그려져서 HTML 에는 없었다.
 */
export const Booting = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.4rem;
  padding: clamp(3rem, 8vw, 10rem) clamp(2.4rem, 8vw, 10rem);
  text-align: center;
  color: #fff;

  & img {
    width: clamp(12rem, 22vw, 18rem);
    height: auto;
    opacity: 0.9;
  }
  & h1 {
    /* 검색엔진을 위해 문서에는 남기되, 화면에서는 로고가 그 역할을 한다. */
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
  & p {
    margin: 0;
    max-width: 44ch;
    font-size: clamp(1.4rem, 1.6vw, 1.6rem);
    line-height: 1.75;
    letter-spacing: -0.025em;
    color: rgba(255, 255, 255, 0.5);
    word-break: keep-all;
  }
`;

export const Container = styled.div`
  width: 100%;
  min-height: 100vh;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  position: relative;
  align-items: center;
  background-color: #000;
`;

export const MainContainer = styled.div`
  /*
   * 100vh - 112px 에 margin-top: 112px 조합이라 모바일에서 헤더 높이(약 60px)와
   * 어긋나 위아래 여백이 맞지 않았다. 화면 전체를 쓰고 내용은 가운데에 둔다.
   * iOS 는 100vh 가 주소창을 포함해 잘리므로 dvh 를 함께 쓴다.
   */
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  margin-top: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
`;
export const MainContainerBG = styled.img`
  width: 100%;
  height: 100%;
  opacity: 0.7;
  object-fit: cover;
  filter: grayscale(1);
  animation: ${color} 3s 0.5s forwards;

  @media (max-width: 820px) {
    object-fit: contain;
  }
`;
export const MainContainerLogo = styled.div`
  width: 56%;
  & img {
    width: 100%;
  }
`;
/**
 * 히어로가 처음 나타나는 순서.
 *
 * 전에는 가운데 묶음 전체가 1초를 기다렸다가 2초에 걸쳐 한꺼번에 떠올랐다.
 * 지금은 위에서부터 한 줄씩 써진다: 문구 → NEXT → 고려대학교.
 * NEXT 는 캔버스라 components/hero/ParticleWordmark 가 같은 방향으로 직접 그린다.
 */
const HERO_WRITE = {
  tagline: { delay: 0.2, duration: 1.15 },
  school: { delay: 1.75, duration: 0.7 },
};

/**
 * 왼쪽부터 드러난다. 마스크의 검은 부분이 요소 폭과 같고 그 오른쪽 끝이
 * 흐려져 있어서, 위치만 밀면 부드러운 경계가 왼쪽에서 오른쪽으로 지나간다.
 */
const written = css`
  -webkit-mask-image: linear-gradient(
    90deg,
    #000 0,
    #000 45.4%,
    transparent 54.5%
  );
  mask-image: linear-gradient(90deg, #000 0, #000 45.4%, transparent 54.5%);
  -webkit-mask-size: 220% 100%;
  mask-size: 220% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
`;
const write = keyframes`
  from { -webkit-mask-position: 100% 0; mask-position: 100% 0; }
  to { -webkit-mask-position: 0% 0; mask-position: 0% 0; }
`;
/* 윤곽선은 색이 다 차면 사라진다 */
const penLift = keyframes`
  to { opacity: 0; }
`;
/* 스크롤하면 가운데 묶음이 사진보다 먼저 올라가며 옅어진다 */
const heroLeave = keyframes`
  to { translate: 0 -9vh; opacity: 0; }
`;
const backdropLeave = keyframes`
  to { transform: translate3d(0, 13%, 0); }
`;
/* 사진이 조금 당겨진 채로 시작해 천천히 물러난다 */
const backdropSettle = keyframes`
  from { transform: scale(1.1); }
  to { transform: scale(1); }
`;

/**
 * 히어로의 글 묶음.
 *
 * 전에는 화면 한가운데에 문구 · 로고 · 학교 이름을 가운데 정렬로 쌓았다.
 * 사진의 로켓이 바로 그 자리에 있어서 로고가 로켓 머리를 덮었고, 사진의
 * 주인공과 로고가 한 자리를 다퉜다. 로고도 화면 폭의 3분의 1 남짓이라 작았다.
 *
 * 위쪽 하늘로 올려 로켓을 비우는 배치도 해 봤는데, 가운데에 있을 때의
 * 무게가 사라져서 되돌렸다. 자리는 화면 한가운데 그대로 둔다.
 *
 * 묶음의 폭이 곧 로고의 폭이다. 문구는 로고의 왼쪽 위 모서리에, 학교 이름은
 * 오른쪽 아래 모서리에 맞춘다. 세 줄을 가운데로 쌓는 대신 로고 하나에 두 줄이
 * 모서리로 붙는다. 읽는 순서(왼쪽 위 → 오른쪽 아래)와 써지는 순서가 같다.
 */
export const MainWrapper = styled.div`
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  /* 학교 이름의 크기를 로고 폭에 맞추려고 변수로 둔다 */
  --mark: min(54vw, 100vh);
  width: var(--mark);
  display: flex;
  flex-direction: column;

  @media (max-width: 820px) {
    --mark: 84vw;
  }

  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${heroLeave} linear both;
      animation-timeline: scroll(root);
      animation-range: 0 70vh;
    }
  }
`;
export const MainTextWrapper = styled.div`
  width: 100%;
  margin-bottom: clamp(14px, 2.4vh, 26px);
  display: flex;
  justify-content: flex-start;
`;
/* 문구. 두 겹의 svg 가 같은 자리에 겹쳐 있다(components/hero/WrittenTagline). */
export const Tagline = styled.div`
  position: relative;
  /* 로고 폭의 절반쯤. 좁은 화면에서는 글자가 읽히는 크기를 지킨다 */
  width: 48%;
  min-width: min(230px, 100%);
  aspect-ratio: 1684 / 126;

  & svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  @media (prefers-reduced-motion: no-preference) {
    & svg {
      ${written}
    }
    /* 색을 채운 겹은 윤곽선보다 조금 늦게 따라온다 */
    & svg:first-child {
      animation: ${write} ${HERO_WRITE.tagline.duration}s
        ${HERO_WRITE.tagline.delay + 0.22}s cubic-bezier(0.45, 0, 0.3, 1) both;
    }
    & svg:last-child {
      animation:
        ${write} ${HERO_WRITE.tagline.duration}s ${HERO_WRITE.tagline.delay}s
          cubic-bezier(0.45, 0, 0.3, 1) both,
        ${penLift} 0.5s
          ${HERO_WRITE.tagline.delay + HERO_WRITE.tagline.duration + 0.1}s
          ease-out forwards;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & svg:last-child {
      display: none;
    }
  }
`;
export const MainTextLionWrapper = styled.div`
  /* 로고의 오른쪽 아래 모서리에 붙는다. 폭을 글자만큼만 잡아야 써지는 경계가
     빈 자리를 지나느라 늦지 않는다. */
  width: fit-content;
  margin-top: clamp(10px, 1.8vh, 20px);
  margin-left: auto;
  color: white;
  font-weight: 700;
  h2 {
    font-size: clamp(18px, calc(var(--mark) * 0.044), 34px);
    letter-spacing: -0.02em;
    line-height: 1.3;
  }

  @media (prefers-reduced-motion: no-preference) {
    ${written}
    animation: ${write} ${HERO_WRITE.school.duration}s ${HERO_WRITE.school.delay}s
      cubic-bezier(0.45, 0, 0.3, 1) both;
  }
`;
/**
 * 배경 사진. 바깥 겹은 스크롤을 따라 천천히 내려가고(사진이 글보다 늦게 떠난다),
 * 안쪽 겹은 처음에 한 번 물러난다. 두 움직임이 같은 transform 을 쓰므로 겹을 나눴다.
 */
export const HeroBackdrop = styled.div`
  position: absolute;
  inset: 0;

  & > div {
    position: absolute;
    inset: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    & > div {
      animation: ${backdropSettle} 2.6s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    @supports (animation-timeline: scroll()) {
      animation: ${backdropLeave} linear both;
      animation-timeline: scroll(root);
      animation-range: 0 100vh;
    }
  }
`;

/**
 * 히어로 맨 아래의 링크 — 이번 기수 활동 기록으로 간다.
 *
 * 처음에는 워드마크 바로 아래에 밑줄 친 작은 글자와 화살표, 앞에 오렌지 사선을
 * 붙여 두었다. 태그라인 · 로고 · 부제 · 작은 CTA 로 쌓이는, 어디서나 보는
 * 랜딩 페이지 구성이 됐고 사선은 뜻 없는 장식으로 읽혔다.
 *
 * 가운데 묶음은 그대로 두고 왼쪽 아래로 내린다. 아래 섹션들의 제목('What We Do',
 * 'This Season')이 왼쪽 정렬의 굵은 흰 글자이므로 같은 축, 같은 문법으로 둔다.
 * 히어로의 끝이자 본문의 첫 줄이다. 아이콘도 밑줄도 판도 두지 않는다.
 */
export const HeroFoot = styled.div`
  position: absolute;
  z-index: 2;
  left: 0;
  right: 0;
  bottom: 0;
  /*
   * 좁은 화면(햄버거 메뉴)에서는 좌우 여백이 가운데 로고 글자의 왼쪽 끝과 맞는다.
   */
  padding: 0 clamp(2.4rem, 8vw, 10rem)
    max(clamp(2.8rem, 6vh, 5.6rem), env(safe-area-inset-bottom));
  /*
   * 상단 내비가 보이는 폭부터는 내비(styles/components/header 의 NavBarContainer)와
   * 같은 여백을 쓴다. 전에는 본문 폭(132rem)에 맞춰 두었는데, 넓은 화면에서 왼쪽
   * 링크는 가장자리에 붙고 오른쪽 버튼은 화면 안쪽에 떠서 한쪽으로 쏠려 보였다
   * (2026-12-28 대표 검토). 이 화면에서 눈에 보이는 축은 내비뿐이므로, 로고 아래에
   * 링크, 메뉴 끝 아래에 버튼이 오게 네 귀퉁이를 맞춘다.
   */
  @media (min-width: 821px) {
    padding-left: clamp(2.4rem, 5vw, 6.8rem);
    padding-right: clamp(2.4rem, 5vw, 6.8rem);
  }
  /*
   * 사진 아래쪽은 불꽃이라 밝다. 그 위에 흰 글자를 그냥 두면 읽히지 않는다.
   * 아래로 갈수록 어두워지게 깔아 글자를 받치고, 검은 다음 섹션으로 이어지게 한다.
   */
  padding-top: clamp(9rem, 20vh, 16rem);
  background: linear-gradient(
    to top,
    rgba(0, 0, 0, 0.82) 0%,
    rgba(0, 0, 0, 0.5) 42%,
    rgba(0, 0, 0, 0) 100%
  );
  pointer-events: none;
  opacity: 0;
  /*
   * 전에는 1.4초를 기다렸다가 1.6초에 걸쳐 나타나서, 다 보이기까지 3초가 걸렸다.
   * 그 사이에 화면을 내려 버리면 이 링크를 못 본다. 바로 나타나게 한다.
   */
  animation: ${fadeIn} 0.6s 0.15s forwards;

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
    animation: none;
  }
`;

/**
 * 표지 아래의 한 줄: 왼쪽에 이번 기수 활동 링크, 오른쪽에 데모데이 참관 신청.
 * 좁은 화면에서는 왼쪽 축에 한 줄씩 쌓인다.
 */
export const HeroLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: clamp(1.8rem, 3vh, 2.4rem) clamp(4rem, 6vw, 8rem);
`;

/**
 * 데모데이 참관 신청. 탑승권 한 장이다(이번 데모데이의 이름이 '출항').
 *
 * 처음에는 옆의 활동 링크와 같은 문법의 글자 링크로 두었는데, 둘이 같은 무게라
 * 데모데이가 눈에 들어오지 않았다(2026-12-28 대표 검토). 이 화면에서 지금 가장
 * 알리고 싶은 것이라 주황으로 채운 하나뿐인 버튼으로 둔다.
 *
 * 왼쪽 쪽지에 날짜, 뜯는 선, 오른쪽에 할 일. 선 위아래의 반원 홈은 마스크로 판다.
 */
export const HeroTicket = styled.a`
  --stub: 9.2rem;
  --notch: 0.7rem;
  pointer-events: auto;
  display: inline-flex;
  align-items: stretch;
  min-height: 6rem;
  color: #111111;
  background: ${THEME.ORANGE};
  border-radius: 1.4rem;
  -webkit-mask-image:
    radial-gradient(
      circle var(--notch) at var(--stub) 0,
      transparent 96%,
      #000
    ),
    radial-gradient(
      circle var(--notch) at var(--stub) 100%,
      transparent 96%,
      #000
    );
  -webkit-mask-composite: source-in;
  mask-image:
    radial-gradient(
      circle var(--notch) at var(--stub) 0,
      transparent 96%,
      #000
    ),
    radial-gradient(
      circle var(--notch) at var(--stub) 100%,
      transparent 96%,
      #000
    );
  mask-composite: intersect;
  transition:
    transform 0.12s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.16s cubic-bezier(0.22, 1, 0.36, 1);

  & > span {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: var(--stub);
    padding-left: 1.8rem;
    border-right: 0.15rem dashed rgba(17, 17, 17, 0.42);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  & > span b {
    font-size: 2.2rem;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  & > span i {
    margin-top: 0.5rem;
    font-size: 1.2rem;
    font-style: normal;
    font-weight: 700;
    letter-spacing: 0.08em;
  }
  & > strong {
    display: inline-flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0 2.2rem 0 2rem;
    font-size: clamp(1.8rem, 2vw, 2rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    white-space: nowrap;
  }
  & svg {
    width: 0.9em;
    height: 0.9em;
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }

  /*
   * 전역 규칙(GlobalStyle 의 a:hover, a:active)이 링크 글자를 주황으로 바꾼다.
   * 이 버튼은 바탕이 주황이라 글자가 사라지므로 글자색을 지킨다.
   */
  &&&:hover,
  &&&:active {
    color: #111111;
  }
  &:active {
    transform: scale(0.97);
  }
  @media (any-hover: hover) {
    &:hover {
      filter: brightness(1.07);
    }
    &:hover svg {
      transform: translateX(5px);
    }
  }
  /* 마스크가 바깥 윤곽선을 잘라내므로 안쪽에 그린다 */
  &:focus-visible {
    outline: 0.3rem solid #111111;
    outline-offset: -0.6rem;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
    & svg {
      transition: none;
    }
  }
`;

export const HeroLink = styled.a`
  pointer-events: auto;
  display: block;
  width: fit-content;
  color: ${THEME.WHITE};

  /*
   * 옆에 버튼이 나란히 놓이는 폭에서는 큰 글자 줄의 가운데를 버튼 가운데에 맞춘다.
   * 아래 끝을 맞추면 글자가 버튼보다 내려앉아 두 줄이 따로 놀았다.
   * (버튼 높이 6rem - 글자 줄 높이) / 2 만큼 올린다.
   */
  @media (min-width: 640px) {
    margin-bottom: calc((6rem - clamp(2.2rem, 2.8vw, 3rem) * 1.25) / 2);
  }

  & small {
    display: block;
    margin-bottom: 0.6rem;
    font-size: 1.4rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.62);
    font-variant-numeric: tabular-nums;
  }
  & strong {
    display: inline-flex;
    align-items: center;
    gap: 1rem;
    font-size: clamp(2.2rem, 2.8vw, 3rem);
    font-weight: 800;
    letter-spacing: -0.035em;
    line-height: 1.25;
  }
  & svg {
    width: 0.9em;
    height: 0.9em;
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }

  @media (any-hover: hover) {
    &:hover svg {
      transform: translateX(6px);
    }
  }
  &:focus-visible {
    outline: 2px solid ${THEME.ORANGE};
    outline-offset: 6px;
  }
`;

export const HomeTwoTextWrapper = styled.span`
  & img {
    width: 380px;
  }
`;
export const Section1 = styled.div`
  width: 100%;
  padding: 20rem 10%;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  overflow-x: hidden;
  & div {
    width: 45%;
    color: white;
  }

  & div:last-child p {
    font-size: 2.2rem;
    margin-top: 1rem;
    line-height: 150%;
  }
  & div:last-child p:first-child {
    font-size: 3.6rem;
    font-weight: 700;
    margin-top: 1rem;
    margin-bottom: 2rem;
  }
  /* 본문 강조는 색이 아니라 굵기로. 오렌지는 누를 수 있는 것에만 남긴다. */
  & div:last-child p b {
    color: #ffffff;
    font-weight: 700;
  }
  @media (max-width: 820px) {
    padding: 10rem 8%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    & div {
      display: flex;
      flex-direction: column;
      width: 100%;
    }
    & div:last-child p {
      font-size: 1.8rem;
    }
    & div:last-child p:first-child {
      font-size: 3.2rem;
    }
  }
`;
/**
 * 소개 문장 아래의 한 줄. 시작 연도와 지금 기수.
 * 위 문장이 주인공이라 이 줄은 작고 연하게 둔다.
 */
export const Origin = styled.p`
  /*
   * Section1 이 안쪽의 모든 p 에 크기와 여백을 주고 있다(div:last-child p).
   * 그 규칙보다 앞서야 하므로 선택자를 세 번 겹친다.
   */
  &&& {
    margin-top: 3.2rem;
    font-size: 1.7rem;
    line-height: 1.7;
    letter-spacing: -0.02em;
    color: rgba(255, 255, 255, 0.62);
    word-break: keep-all;
  }

  @media (max-width: 820px) {
    &&& {
      font-size: 1.6rem;
    }
  }
`;

export const Section2 = styled.div`
  /*
   * #1b1b1b 은 검정(#000)과 차이가 작아 '띠를 깔다 만' 것처럼 보였다.
   * 배경을 걷고 간격으로만 나눈다.
   */
  width: 100%;
  background-color: transparent;
  padding: clamp(6rem, 10vw, 11rem) clamp(2.4rem, 8vw, 10rem);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  color: white;
`;
export const TextWrapper = styled.div`
  /*
   * 섹션 제목이 오렌지 + 가운데 정렬이라 홈만 다른 문법을 쓰고 있었다.
   * 다른 페이지는 이미 흰/검정 + 왼쪽 정렬이라 홈에 들어오면 톤이 튄다.
   * 색으로 만든 위계를 크기와 굵기로 옮긴다.
   */
  width: 100%;
  max-width: 132rem;
  margin: 0 auto;
  word-break: keep-all;
  color: #fff;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;

  & > span {
    font-size: clamp(2.6rem, 4vw, 4.2rem);
    font-weight: 800;
    letter-spacing: -0.035em;
    line-height: 1.2;
  }
  & span b {
    color: #ffffff;
    font-weight: inherit;
  }
  & p {
    font-size: clamp(1.6rem, 1.8vw, 1.9rem);
    line-height: 1.75;
    letter-spacing: -0.025em;
    color: rgba(255, 255, 255, 0.62);
    margin-top: 1.4rem;
  }
`;

interface NextInlineLogoProps {
  width?: string;
  marginLeft?: string;
  marginRight?: string;
}

export const NextInlineLogo = styled.img<NextInlineLogoProps>`
  position: relative;
  top: -3px;
  width: ${({ width }) => width ?? "120px"};
  display: inline-block;
  margin-left: ${({ marginLeft }) => marginLeft ?? "10px"};
  margin-right: ${({ marginRight }) => marginRight ?? "3px"};
`;

interface NextInlineLogoProps2 {
  width?: string;
  marginLeft?: string;
  marginRight?: string;
}

export const NextInlineLogo2 = styled.img<NextInlineLogoProps2>`
  position: relative;
  top: -3px;
  width: ${({ width }) => width ?? "120px"};
  display: inline-block;
  margin-left: ${({ marginLeft }) => marginLeft ?? "10px"};
  margin-right: ${({ marginRight }) => marginRight ?? "3px"};

  @media (max-width: 820px) {
    width: 80px;
  }
`;

export const LottieContainer = styled.div`
  /*
   * width: 125% 라 부모보다 넓어져 화면 밖으로 55px 삐져나오고 가로 스크롤이 생겼다.
   * 세 항목을 고른 격자로 두면 폭을 넘길 이유가 없다.
   */
  width: 100%;
  max-width: 116rem;
  margin: 0 auto;
  padding: clamp(3.2rem, 5vw, 6rem) 0;
  position: relative;

  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(2rem, 3vw, 4rem);
  align-items: start;

  @media (max-width: 820px) {
    grid-template-columns: 1fr;
    justify-items: center;
  }
`;
/**
 * '창업' 마무리 블록.
 * LottieWrapper 를 그대로 재사용하면 세 항목용으로 잡은 최소 높이가 걸려
 * 로켓 아래에 큰 빈 공간이 생긴다. 이 블록만 높이를 내용에 맡긴다.
 */
export const FinaleWrapper = styled.div`
  width: 100%;
  max-width: 116rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;

  & > div:first-child {
    width: auto;
    min-height: 0;
  }
  & > div:first-child svg,
  & > div:first-child canvas {
    max-height: clamp(14rem, 18vw, 20rem);
    width: auto;
  }

  & p {
    margin-top: 1.2rem;
    font-size: clamp(1.45rem, 1.6vw, 1.6rem);
    letter-spacing: -0.025em;
    color: rgba(255, 255, 255, 0.62);
  }
  & h2 {
    margin-top: 0.6rem;
    font-size: clamp(2.4rem, 3.4vw, 3.4rem) !important;
    font-weight: 800;
    letter-spacing: -0.035em;
    color: #ffffff;
  }
`;

export const ArrowBG = styled.div`
  /*
   * 부모(LottieContainer)가 max-width: 116rem 으로 좁아지면서 삼각형이
   * 그 폭에 갇혀 좌우가 잘렸다. 화면 폭 전체로 펴서 꼭짓점이 살아 있게 한다.
   */
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  /* 화면 폭을 의도적으로 쓰지만 스크롤바만큼 넘치지 않게 실제 폭을 쓴다 */
  width: 100%;
  max-width: 100vw;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  background: linear-gradient(rgba(247, 148, 30, 0), rgba(247, 148, 30, 0.1));
  clip-path: polygon(0 0, 100% 0, 100% 50%, 50% 100%, 0 50%);

  /*
   * 모바일에서는 세 항목이 세로로 쌓여 섹션이 길어지는데, 삼각형이 그 높이를
   * 그대로 따라가며 아래쪽에 검정 구간을 크게 만든다. 좁은 화면에서는 뺀다.
   */
  @media (max-width: 820px) {
    display: none;
  }
`;

export const LottieWrapper = styled.div`
  /*
   * 로티마다 원본 여백이 달라 그대로 두면 아래 라벨이 계단처럼 어긋난다.
   * 그림 영역 높이를 고정해 세 항목의 제목이 같은 선에서 시작하게 한다.
   */
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;

  /*
   * 로티마다 감싸는 DOM 구조가 달라 특정 자식을 지정하면 어떤 건 뭉개진다.
   * 높이를 강제하지 않고 최소 높이만 확보해 라벨 줄을 맞춘다.
   */
  & > div:first-child {
    width: 100%;
    min-height: clamp(16rem, 20vw, 22rem);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  & > div:first-child svg,
  & > div:first-child canvas {
    max-height: clamp(16rem, 20vw, 22rem);
    width: auto;
  }

  & h2 {
    margin-top: 1.6rem;
    font-size: clamp(1.7rem, 2vw, 2rem);
    font-weight: 750;
    letter-spacing: -0.03em;
    color: #ffffff;
  }
  & p {
    margin-top: 0.8rem;
    font-size: clamp(1.45rem, 1.6vw, 1.6rem);
    line-height: 1.6;
    letter-spacing: -0.025em;
    color: rgba(255, 255, 255, 0.62);
  }
`;

export const MoreBtn = styled.div`
  /* '>>' 는 텍스트 기호라 폰트마다 모양이 달라진다. 화살표는 SVG 로 그린다. */
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  min-height: 4.4rem;
  padding: 0 0.2rem;
  cursor: pointer;
  color: ${THEME.WHITE};
  font-size: 1.6rem;
  font-weight: 600;
  letter-spacing: -0.025em;

  & span:first-child {
    box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.32);
    transition: box-shadow 0.18s ease;
  }
  & svg {
    width: 1.6rem;
    height: 1.6rem;
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }

  @media (any-hover: hover) {
    &:hover span:first-child {
      box-shadow: inset 0 -1px 0 ${THEME.ORANGE};
    }
    &:hover svg {
      transform: translateX(4px);
    }
  }
`;

export const PartnerContainer = styled.div`
  /*
   * 이전에는 로고를 20% 폭 flex 로 늘어놓아 원본 비율에 따라 크기가 요동쳤고
   * 마지막 줄이 어색하게 남았다. 같은 크기의 칸을 주고 그 안에서 맞춘다.
   */
  width: 100%;
  max-width: 116rem;
  margin: 0 auto;
  padding: clamp(3.2rem, 5vw, 5.6rem) clamp(2.4rem, 4vw, 4.8rem);
  background: #fff;
  border-radius: 24px;
  @supports (corner-shape: squircle) {
    corner-shape: squircle;
    border-radius: 34px;
  }

  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(2.4rem, 3.5vw, 4rem) clamp(2rem, 3vw, 3.2rem);
  align-items: center;
  justify-items: center;

  @media (min-width: 36rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (min-width: 56rem) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  @media (min-width: 76rem) {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  & div {
    width: 100%;
    max-width: 15rem;
    margin: 0;
    aspect-ratio: 3 / 2;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  & div img {
    width: 100%;
    height: 100%;
    min-height: 0;
    object-fit: contain;
  }
`;

/**
 * 푸터
 *
 * 문구는 기존 다섯 줄 그대로 두고 구조만 바꾼다.
 * 위쪽은 학회 정보와 연락처를 두 단으로, 아래쪽은 얇은 선으로 나눠
 * 저작권과 소셜을 양 끝에 붙인다. 모바일에서는 한 단으로 쌓인다.
 */
export const Footer = styled.footer`
  width: 100%;
  background: #000;
  color: #fff;
  padding: clamp(4rem, 6vw, 6.4rem) clamp(2.4rem, 8vw, 10rem)
    max(clamp(3rem, 4vw, 4rem), env(safe-area-inset-bottom));

  & h3 {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2rem);
    font-weight: 700;
    letter-spacing: -0.03em;
  }
  & p {
    margin: 0;
    font-size: 1.5rem;
    line-height: 1.7;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.62);
  }
  & a {
    color: inherit;
    /* 긴 이메일이 좁은 화면에서 컨테이너를 뚫지 않게 */
    overflow-wrap: anywhere;
  }
  @media (any-hover: hover) {
    & a:hover {
      color: #ffffff;
    }
  }
`;

export const FooterTop = styled.div`
  display: grid;
  gap: clamp(2.4rem, 4vw, 4rem);
  padding-bottom: clamp(2.8rem, 4vw, 4rem);

  /* 넓어지면 학회 정보와 연락처를 좌우로 나눈다 */
  @media (min-width: 48rem) {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  }
`;
export const FooterContacts = styled.div`
  display: grid;
  gap: 0.4rem;

  & p {
    /* 번호가 세로로 겹칠 때 자릿수가 흔들리지 않게 */
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 48rem) {
    justify-items: end;
    text-align: right;
  }
`;

export const FooterBottom = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.6rem;
  padding-top: clamp(2rem, 3vw, 2.8rem);
  border-top: 1px solid rgba(255, 255, 255, 0.12);
`;

export const FooterSocials = styled.div`
  display: flex;
  align-items: center;
  gap: 0.8rem;

  & a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    /* 손가락으로 누를 수 있는 최소 크기 */
    width: 4.4rem;
    height: 4.4rem;
    border-radius: 10px;
    color: rgba(255, 255, 255, 0.62);
    transition:
      background 0.16s ease,
      color 0.16s ease;
  }
  & a svg {
    width: 2rem;
    height: 2rem;
  }
  @media (any-hover: hover) {
    & a:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
    }
  }
  & a:focus-visible {
    outline: 2px solid ${THEME.ORANGE};
    outline-offset: 2px;
  }
`;

export const FooterCopyright = styled.p`
  margin: 0 !important;
  font-size: 1.3rem !important;
  color: rgba(255, 255, 255, 0.4) !important;
  font-variant-numeric: tabular-nums;
`;

/** 저작권 표기와 약관 링크를 한 덩어리로 묶는다. 좁아지면 아래로 접힌다. */
export const FooterMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 1.6rem;
`;

export const FooterLegal = styled.nav`
  display: flex;
  align-items: center;
  gap: 1.4rem;

  & a {
    font-size: 1.3rem;
    font-weight: 500;
    letter-spacing: -0.025em;
    color: rgba(255, 255, 255, 0.4);
    transition: color 0.16s ease;
  }
  /* 두 링크 사이 구분은 점 하나로 충분하다 */
  & a + a::before {
    content: "";
    display: inline-block;
    width: 2px;
    height: 2px;
    margin-right: 1.4rem;
    vertical-align: 0.4em;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.24);
  }
`;

/* ------------------------------------------------------------------ */
/* 히어로 워드마크 — 입자로 그리는 NEXT                                  */
/* 기존 MainContainerLogo 자리를 대체한다. 나머지 섹션은 그대로 둔다.      */
/* ------------------------------------------------------------------ */

export const ParticleMark = styled.div`
  /* 로고 원본이 7789 x 1757 이라 정확히 그 비율로 박스를 잡는다.
     비율이 안 맞으면 캔버스 안에 위아래 빈 공간이 생겨
     'Accelerate Your Potential' 과 '고려대학교' 사이가 벌어진다. */
  /* 글 묶음의 폭이 곧 로고의 폭이다(MainWrapper) */
  width: 100%;
  aspect-ratio: 7789 / 1757;
  position: relative;
  cursor: crosshair;
  touch-action: pan-y; /* 세로 스크롤은 살리고 가로 제스처만 캔버스가 받는다 */

  /* aspect-ratio 는 내용물의 자동 최소 높이를 이기지 못한다.
     캔버스가 흐름 안에 있으면 자기 높이(168px)로 박스를 밀어올려
     비율이 무시되고 위아래 빈 공간이 생긴다. 흐름에서 빼낸다. */
  & > div {
    position: absolute;
    inset: 0;
  }

  & canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

/* 화면에는 안 보이지만 스크린리더와 검색엔진에는 읽히는 실제 제목.
   캔버스에는 텍스트가 없으므로 이게 없으면 페이지에 h1 이 사라진다. */
export const VisuallyHidden = styled.h1`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;
