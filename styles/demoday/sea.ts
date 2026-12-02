import styled from "styled-components";

import { NARROW, WIDE, grain } from "./base";

/**
 * 표지의 풍경: 해 지는 바다.
 *
 * 2026-12-02, 대표: "출항이니까 배가 움직여도 될 것 같고", "배경도 그럴듯한, 퀄리티
 * 높은 배경", "리퀴드 글라스". 표지는 여전히 주황 한 장이다 - 하늘, 해, 먼바다,
 * 앞바다를 전부 같은 주황 계열의 밝기 차이로만 그린다. 다른 색을 들이지 않아야 검은
 * 큰 글자가 그대로 읽히고, 사진을 깐 것처럼 번잡해지지 않는다.
 *
 * 깊이는 넷이다(뒤에서 앞으로).
 *   하늘     색면의 바탕. 위는 조금 깊고 수평선 쪽이 밝다.
 *   해       수평선에 반쯤 걸린 원. 큰 글자 사이의 빈 자리에 선다.
 *   먼바다   수평선 아래의 띠. 날짜 글자가 이 위에 선다. 윤슬은 캔버스가 그린다.
 *   앞바다   실제로 움직이는 물(캔버스)과 유리 배. 눈금은 물 아래에 비친다.
 *
 * 치수는 아래 SEA 한 곳에 둔다. 스타일과 물리(components/demoday/Sea.tsx)가 함께 읽는다.
 */

export const SEA = {
  wide: { level: 40, horizon: 114, sun: 310, sunAt: 0.5, canvas: 260, scale: 1.34 },
  narrow: { level: 28, horizon: 86, sun: 190, sunAt: 0.76, canvas: 200, scale: 0.8 },
} as const;

/** 배 한 척의 상자(px)와 그 안에서 무게중심의 자리. 물리의 선체 치수와 맞춘 값이다. */
export const SHIP = { box: 96, cx: 48, cy: 70 } as const;

const SKY = "linear-gradient(180deg, #f18811 0%, #f7941e 30%, #fba536 66%, #ffb650 100%)";
const FAR = "linear-gradient(180deg, #ea8414 0%, #e27b0d 46%, #d97008 100%)";

export const Scene = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background: ${SKY};
`;

/* 해. 수평선에 반쯤 걸려 있고, 아래 반은 먼바다가 가린다. */
export const Sun = styled.div`
  position: absolute;
  border-radius: 50%;
  transform: translate(-50%, 50%);
  background: linear-gradient(180deg, #ffe7b3 0%, #ffd286 46%, #ffbe5e 100%);

  ${NARROW} {
    left: ${SEA.narrow.sunAt * 100}%;
    bottom: ${SEA.narrow.horizon}px;
    width: ${SEA.narrow.sun}px;
    height: ${SEA.narrow.sun}px;
  }
  ${WIDE} {
    left: ${SEA.wide.sunAt * 100}%;
    bottom: ${SEA.wide.horizon}px;
    width: ${SEA.wide.sun}px;
    height: ${SEA.wide.sun}px;
  }

  /* 해 둘레의 빛. 원 밖으로 넓게, 아주 옅게 번진다. */
  &::before {
    content: "";
    position: absolute;
    inset: -62%;
    border-radius: 50%;
    background: radial-gradient(
      closest-side,
      rgba(255, 222, 158, 0.5) 0%,
      rgba(255, 206, 128, 0.26) 44%,
      rgba(255, 196, 110, 0) 100%
    );
  }
`;

/* 먼바다. 수평선은 밝은 한 줄로 긋는다 - 하늘과 물이 만나는 곳이 가장 밝다. */
export const FarSea = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background: ${FAR};
  box-shadow: inset 0 1px 0 rgba(255, 226, 170, 0.75);

  ${NARROW} {
    height: ${SEA.narrow.horizon}px;
  }
  ${WIDE} {
    height: ${SEA.wide.horizon}px;
  }

  /* 해 바로 아래의 물은 빛을 받아 밝다(빛기둥). 윤슬이 그 위에서 반짝인다. */
  &::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    width: 46%;
    transform: translateX(-50%);
    background: radial-gradient(
      ellipse 50% 120% at 50% 0%,
      rgba(255, 214, 140, 0.5) 0%,
      rgba(255, 200, 120, 0.2) 46%,
      rgba(255, 190, 110, 0) 100%
    );
  }
  ${NARROW} {
    &::before {
      left: ${SEA.narrow.sunAt * 100}%;
      width: 70%;
    }
  }
  ${WIDE} {
    &::before {
      left: ${SEA.wide.sunAt * 100}%;
    }
  }
`;

/*
 * 인쇄물의 결. 색면은 포스터다 - 잉크가 종이에 먹은 결을 맨 위에 얹는다.
 * 가짜 요소(::after)로 두지 않는다. 이 스타일 처리기는 data 주소가 든 규칙 뒤에 오는
 * 미디어 규칙을 그 가짜 요소의 것으로 잘못 묶는다(표지의 여백이 통째로 사라졌었다).
 */
export const Grain = styled.div`
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  ${grain(0.2, "multiply")}
`;

/*
 * 앞뒤 순서(뒤에서 앞으로): 눈금 1 · 윤슬 1 · 날짜 글자 2 · 배 3 · 앞바다 4 · 바늘 5 · 결 6.
 * 배는 날짜 글자보다 앞이고(지나갈 때 글자를 가린다), 앞바다는 배보다 앞이다(잠긴 선체가
 * 물에 비쳐 보인다). 윤슬은 글자 위에 올라오면 안 되므로 뒤쪽 장에 따로 그린다.
 */
export const FarWater = styled.canvas`
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  z-index: 1;
  pointer-events: none;

  ${NARROW} {
    height: ${SEA.narrow.canvas}px;
  }
  ${WIDE} {
    height: ${SEA.wide.canvas}px;
  }
`;

/* 움직이는 물과 물방울. 표지의 아래쪽만 덮는다. 누르는 것을 막지 않는다. */
export const Water = styled.canvas`
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  z-index: 4;
  pointer-events: none;

  ${NARROW} {
    height: ${SEA.narrow.canvas}px;
  }
  ${WIDE} {
    height: ${SEA.wide.canvas}px;
  }
`;

/* ─── 배 ─────────────────────────────────────────────────────────────── */

/*
 * 배. 선체는 두께와 광택이 있는 그림이고(Sea.tsx 의 ShipArt), 돛은 유리다 - 뒤의 해와 큰
 * 글자가 그대로 비친다.
 *
 * 돛에 뒤를 흐리는 유리(backdrop-filter)는 쓰지 않는다. 써 봤는데, 모양대로 오려 낸
 * 요소에서는 흐림이 오린 모양이 아니라 네모난 상자 전체에 걸려 배 뒤에 밝은 네모가
 * 생겼다. 비치는 것과 가장자리의 빛만으로 유리로 읽힌다.
 *
 * 자리와 기울기는 물리가 매 장면 transform 으로 적는다.
 */
export const ShipWrap = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  z-index: 3;
  width: ${SHIP.box}px;
  height: ${SHIP.box}px;
  transform-origin: ${SHIP.cx}px ${SHIP.cy}px;
  will-change: transform;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;

  &[data-held] {
    cursor: grabbing;
  }
  /* 물리가 자리를 잡기 전에는 보이지 않는다(왼쪽 위 구석에서 번쩍이지 않게). */
  &:not([data-ready]) {
    visibility: hidden;
  }
`;

/* 좌우로 도는 것은 안쪽에서 한다. 바깥은 자리와 기울기만 맡는다. */
export const ShipBody = styled.div`
  position: absolute;
  inset: 0;
  transform-origin: ${SHIP.cx}px ${SHIP.cy}px;
  /* 제 그림자를 끌고 다닌다. 공중에 들었을 때 떠 보이고, 물 위에서는 선체 밑이 깊어진다. */
  filter: drop-shadow(0 4px 4px rgba(108, 44, 0, 0.3));

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
`;

const SAILS = "M49 9 L49 50 L17 50 Q25 27 49 9 Z M53 13 Q75 30 87 50 L53 50 Z";
const HULL =
  "M5 56 Q6 53.2 10 54 L82 54 Q89 53.6 94 49.5 Q93 62 81 70 Q67 77.5 48 77.5 Q29 77.5 17 71 Q8 65.5 5 56 Z " +
  "M26 44 H40 Q42 44 42 46 V54 H24 V46 Q24 44 26 44 Z";

export const SHIP_PATH = { sails: SAILS, hull: HULL } as const;

export const Sails = styled.div`
  position: absolute;
  inset: 0;
  clip-path: path("${SAILS}");
  background: linear-gradient(
    158deg,
    rgba(255, 255, 255, 0.88) 0%,
    rgba(255, 255, 255, 0.56) 50%,
    rgba(255, 244, 226, 0.4) 100%
  );

  /* 투명도를 줄이라고 한 사람에게는 비치지 않는 돛을 준다. */
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    background: #fff4e2;
  }
`;
