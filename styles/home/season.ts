import styled from "styled-components";
import { squircle, liftOnDark } from "styles/surface";

/**
 * 홈의 'This Season' — 이번 기수 사진이 옆으로 흐르는 띠
 *
 * 바로 위 'What We Do' 는 세션 → 프로젝트 → 데모데이라는 틀을 설명한다.
 * 이 띠는 그 틀 안에서 이번 학기에 실제로 일어난 일을 보여준다. 설명은 위에서
 * 끝났으므로 여기는 글을 줄이고 사진이 말하게 한다.
 *
 * 격자로 놓으면 장수가 바뀔 때마다 마지막 줄이 깨진다. 한 줄로 흘리면 장수와
 * 무관하다(데모데이 탭의 VC 로고 띠와 같은 이유, 같은 방식).
 */

export const Wrap = styled.section`
  width: 100%;
  padding: clamp(6rem, 10vw, 11rem) 0;
  color: #fff;
`;

/** 제목과 버튼은 다른 섹션과 같은 좌우 여백 안에 둔다. 띠만 화면 끝까지 간다. */
export const Inner = styled.div`
  width: 100%;
  padding-inline: clamp(2.4rem, 8vw, 10rem);
`;

export const Track = styled.div`
  display: flex;
  width: max-content;
  gap: clamp(1.4rem, 2vw, 2.4rem);
  /* 띠의 끝과 처음이 같은 간격으로 이어지게 */
  padding-right: clamp(1.4rem, 2vw, 2.4rem);
  animation: nextSeasonDrift 70s linear infinite;

  @keyframes nextSeasonDrift {
    from {
      transform: translate3d(0, 0, 0);
    }
    to {
      transform: translate3d(-50%, 0, 0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Marquee = styled.a`
  display: block;
  position: relative;
  overflow: hidden;
  margin-top: clamp(3.6rem, 5vw, 5.6rem);
  /* 그림자가 위아래로 잘리지 않게 */
  padding-block: 1rem 2rem;
  color: inherit;

  --fade: 2.4rem;
  @media (min-width: 48rem) {
    --fade: 9rem;
  }
  -webkit-mask-image: linear-gradient(
    to right,
    transparent 0,
    #000 var(--fade),
    #000 calc(100% - var(--fade)),
    transparent 100%
  );
  mask-image: linear-gradient(
    to right,
    transparent 0,
    #000 var(--fade),
    #000 calc(100% - var(--fade)),
    transparent 100%
  );

  /* 포인터가 있는 환경에서만 멈춘다. 터치에서는 hover 가 고착돼 멈춘 채 남는다. */
  @media (any-hover: hover) {
    &:hover ${Track} {
      animation-play-state: paused;
    }
  }

  &:focus-visible {
    outline: 2px solid #f7941e;
    outline-offset: 4px;
  }

  /* 움직임을 끈 환경에서는 직접 넘겨 본다 */
  @media (prefers-reduced-motion: reduce) {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
`;

export const Tile = styled.figure`
  flex: 0 0 auto;
  margin: 0;
`;

/**
 * 높이를 고정하고 폭은 사진 비율을 따른다. 16:9 와 4:3 이 섞여 있어
 * 타일 폭이 저절로 달라지고, 그 차이가 띠의 리듬이 된다.
 */
export const TilePhoto = styled.div<{ $ratio: number }>`
  position: relative;
  height: clamp(17rem, 21vw, 26rem);
  aspect-ratio: ${({ $ratio }) => $ratio};
  overflow: hidden;
  background: #1a1a1a;
  ${squircle(18)}
  ${liftOnDark}

  & img {
    object-fit: cover;
  }
`;

export const TileCaption = styled.figcaption`
  display: flex;
  align-items: baseline;
  gap: 0.8rem;
  margin-top: 1.2rem;
  font-size: 1.5rem;
  font-weight: 650;
  letter-spacing: -0.025em;
  color: #fff;
  white-space: nowrap;

  & small {
    font-size: 1.3rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.56);
    font-variant-numeric: tabular-nums;
  }
`;

export const More = styled.div`
  display: flex;
  justify-content: flex-end;
  width: 100%;
  max-width: 132rem;
  margin: clamp(3.2rem, 4vw, 4.8rem) auto 0;
`;

/**
 * 사진 띠에 이어지는 구역(홈의 Demo Day). 위 구역의 아래 여백이 이미 있어서
 * 위 여백은 두지 않는다. 둘이 한 묶음으로 읽힌다.
 */
export const Sequel = styled(Wrap)`
  padding-top: 0;
`;

/** 제목 아래의 큰 칸 하나. 다른 구역의 본문 폭과 같다. */
export const Feature = styled.div`
  width: 100%;
  max-width: 132rem;
  margin: clamp(3.2rem, 4vw, 4.8rem) auto 0;
`;
