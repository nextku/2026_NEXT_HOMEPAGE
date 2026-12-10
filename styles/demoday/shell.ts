import styled, { css, keyframes } from "styled-components";

import Glass from "components/demoday/Glass";

import { EASE, EASE_SHEET, NARROW, WIDE, squircle } from "./base";

/** 작업 공간의 뼈대: 떠 있는 내비게이션과 본문 자리. */

export const Root = styled.div`
  position: relative;
  isolation: isolate;
`;

const pageIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

export const Main = styled.main`
  /*
     화면이 바뀔 때. 탭을 누르면 지금 화면이 먼저 옅어지고(가는 중), 다음 화면은
     옅은 데서 올라온다. 누른 뒤 아무 일도 없는 시간이 없게 하려는 것이다.
     투명도만 쓴다 - 이 안에는 화면에 붙어 있는 막대(제출, 댓글)가 있어서 위치를
     움직이면 그것들이 함께 흔들린다.
  */
  /* backwards 다. both 로 두면 끝난 뒤에도 투명도 1 을 쥐고 있어서 아래의 흐려짐이 먹지 않는다. */
  animation: ${pageIn} 280ms ${EASE} backwards;
  transition: opacity 180ms ${EASE};

  &[data-pending] {
    opacity: 0.38;
    /* 바로 끝나는 이동에서는 깜빡이지 않게 조금 기다렸다가 옅어진다. */
    transition-delay: 90ms;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }

  /* 모바일에서는 아래 탭 바가 본문 끝을 가린다. 그만큼 비워 둔다. */
  ${NARROW} {
    padding-bottom: calc(108px + env(safe-area-inset-bottom));
  }
  ${WIDE} {
    padding-bottom: 120px;
  }
`;

/** 본문 폭. 화면이 아무리 넓어도 글줄이 한없이 길어지지 않게 한다. */
export const Column = styled.div`
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding-inline: var(--gutter);
`;

/* ─── 데스크톱: 위쪽 캡슐 ─────────────────────────────────────────────── */

export const TopBar = styled.div`
  position: fixed;
  z-index: 60;
  top: 20px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  pointer-events: none;

  ${NARROW} {
    display: none;
  }
`;

export const Capsule = styled(Glass)`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 2px;
  height: 50px;
  padding: 5px;
  border-radius: 999px;
`;

export const Brand = styled.a`
  display: inline-flex;
  align-items: center;
  height: 40px;
  padding: 0 14px 0 13px;
  border-radius: 999px;
  color: var(--ink);
`;

/* 탭들이 놓이는 자리. 지금 탭을 알리는 흰 면(Pill)이 이 안에서 옮겨 다닌다. */
export const Tabs = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
`;

export const TabGrid = styled.div`
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
`;

/*
 * 지금 탭의 흰 면. 탭이 바뀌면 그 자리로 미끄러진다(components/demoday/NavPill).
 * 시트가 올라올 때 쓰는 곡선을 쓴다 - 빨리 떠나서 천천히 앉는다.
 */
export const Pill = styled.span<{ $move: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  border-radius: 999px;
  background: var(--nav-pill);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  pointer-events: none;
  will-change: transform, width;
  transition: ${(p) =>
    p.$move
      ? `transform 420ms ${EASE_SHEET}, width 420ms ${EASE_SHEET}, height 420ms ${EASE_SHEET}, opacity 160ms ${EASE}`
      : "none"};

  ${NARROW} {
    border-radius: 20px;
    @supports (corner-shape: squircle) {
      corner-shape: squircle;
      border-radius: 28px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const tabBase = css`
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  transition:
    color 200ms ${EASE},
    transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
`;

/*
 * 지금 자리는 색이 아니라 면으로 알린다. 유리 위에 불투명한 흰 면이 올라가면
 * 그것만으로 충분히 구분되고, 주황은 주된 행동을 위해 남겨 둔다.
 */
export const Tab = styled.a<{ $on: boolean }>`
  ${tabBase}
  height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 14.5px;
  /* 굵기는 바꾸지 않는다. 굵어지면 너비가 달라져 흰 면이 앉은 뒤에 한 번 더 움직인다. */
  font-weight: 600;
  color: ${(p) => (p.$on ? "var(--ink)" : "var(--ink-2)")};

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }
  }
`;

export const Me = styled.a`
  ${tabBase}
  height: 40px;
  margin-left: 6px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  background: rgba(128, 128, 128, 0.14);
`;

/* ─── 모바일: 위쪽 한 줄과 아래 탭 바 ─────────────────────────────────── */

export const MobileTop = styled.div`
  display: none;

  ${NARROW} {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 52px;
    padding: 0 var(--gutter);
    font-size: 14px;
    font-weight: 600;
  }
`;

export const TabBarWrap = styled.div`
  display: none;

  ${NARROW} {
    display: block;
    position: fixed;
    z-index: 60;
    left: 12px;
    right: 12px;
    bottom: calc(10px + env(safe-area-inset-bottom));
  }
`;

export const TabBar = styled(Glass)`
  padding: 6px;
  ${squircle(26)}
`;

export const TabItem = styled.a<{ $on: boolean }>`
  ${tabBase}
  flex-direction: column;
  gap: 3px;
  min-height: 52px;
  font-size: 11.5px;
  font-weight: 600;
  color: ${(p) => (p.$on ? "var(--ink)" : "var(--ink-2)")};
  ${squircle(20)}

  /* 누르면 아이콘이 살짝 눌렸다 튀어 오른다. 고른 탭의 아이콘은 조금 크다. */
  svg {
    transition: transform 320ms ${EASE_SHEET};
    transform: ${(p) => (p.$on ? "translateY(-1px) scale(1.08)" : "none")};
  }
`;

/* ─── 들어오기 전 ─────────────────────────────────────────────────────── */

export const Gate = styled.div`
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  text-align: center;

  h1 {
    font-family: var(--f-poster);
    font-weight: 800;
    font-size: 28px;
    line-height: 1.3;
    letter-spacing: -0.03em;
  }
  p {
    margin-top: 10px;
    color: var(--ink-2);
    font-size: 15px;
    line-height: 1.65;
  }
`;

export const InkButton = styled.a`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 50px;
  padding: 0 24px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font-size: 15px;
  font-weight: 650;
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
`;

const sweep = keyframes`
  from { background-position: 120% 0; }
  to   { background-position: -120% 0; }
`;

/**
 * 읽는 동안의 자리 표시.
 *
 * 상자가 아니라 글줄 모양이다. 실제 내용이 글이므로 자리 표시도 글의 높이와
 * 길이를 가져야 내용이 들어올 때 화면이 덜 움직인다.
 */
/**
 * 주황 낱말. 글 사이에서 한 낱말만 주황으로 세운다. 지금은 `상금` 에만 쓴다
 * (docs/demoday/DESIGN.md 5-1). 배지나 면으로 키우지 않는다.
 *
 * 선택자를 겹쳐 쓴다. 이 낱말이 들어가는 자리마다 `em` 이나 `small` 에 건 규칙이
 * 있어서(팀 화면의 회차 줄은 `em` 이 도장 색이다) 한 겹으로는 그 규칙에 진다.
 */
export const Accent = styled.em`
  && {
    margin: 0;
    font-style: normal;
    font-weight: 700;
    color: var(--accent-ink);
  }
`;

export const Line = styled.span<{ $w?: string; $h?: number }>`
  display: block;
  width: ${(p) => p.$w ?? "100%"};
  height: ${(p) => p.$h ?? 14}px;
  border-radius: ${(p) => Math.min((p.$h ?? 14) / 2, 10)}px;
  /* 바닥 위에서도 흰 면 위에서도 보여야 해서, 정해진 색이 아니라 옅은 회색을 얹는다. */
  background: linear-gradient(
      90deg,
      transparent 30%,
      rgba(128, 128, 128, 0.12) 50%,
      transparent 70%
    )
    rgba(128, 128, 128, 0.14);
  background-size: 240% 100%;
  animation: ${sweep} 1.6s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* ─── 미리보기 조작(개발 서버에서만) ──────────────────────────────────── */

export const PreviewBar = styled.div`
  position: fixed;
  z-index: 70;
  left: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 7px 7px 16px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);

  /*
     좁은 화면에서는 위로 올린다. 아래에는 탭 바와 제출 막대가 있어서, 같은
     자리에 두면 제출 단추를 가린다. 개발할 때만 보이는 막대라 위를 써도 된다.
  */
  ${NARROW} {
    left: 12px;
    right: 12px;
    /* 위쪽 한 줄(로고와 계정 단추) 바로 아래. 그 줄을 덮으면 계정 메뉴를 누를 수 없다. */
    top: calc(58px + env(safe-area-inset-top));
    bottom: auto;
    justify-content: space-between;
  }
`;
