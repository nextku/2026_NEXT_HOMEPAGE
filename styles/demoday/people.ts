import styled, { css, keyframes } from "styled-components";

import { EASE, EASE_SHEET, NARROW, WIDE, float, poster, squircle } from "./base";
import { rowHover } from "./motion";

/*
 * 사람의 이름과, 이름을 누르면 뜨는 프로필 카드.
 *
 * 이름은 본문 속의 글자처럼 조용히 둔다. 밑줄도 색도 없다가 올리면 밑줄만 선다.
 * 평가자 이름이 줄지어 있는 자리마다 단추 모양이 서면 그 줄이 메뉴처럼 보인다.
 *
 * 카드는 떠 있는 흰 면이다(DESIGN.md 5, 8). 글라스를 쓰지 않는다 - 글을 읽는
 * 자리이고, 글라스는 내비게이션과 편집 도구에만 쓴다.
 */

/* ─── 이름 ─────────────────────────────────────────────────────────────── */

export const Trigger = styled.button<{ $face?: boolean }>`
  position: relative;
  display: inline;
  padding: 0;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  text-align: inherit;
  cursor: pointer;
  border-radius: 4px;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  transition: text-decoration-color 120ms ${EASE};

  @media (hover: hover) {
    &:hover {
      text-decoration-color: currentColor;
    }
  }
  &[aria-expanded="true"] {
    text-decoration-color: currentColor;
  }

  /*
     좁은 화면에서는 손가락이 닿는 자리를 글자보다 넓게 잡는다. 글자 크기를
     키우면 줄이 흐트러지므로, 보이지 않는 면을 위아래로 덧댄다.
  */
  ${NARROW} {
    &::after {
      content: "";
      position: absolute;
      inset: -15px -3px;
    }
  }

  /*
     얼굴이 붙은 이름. 글머리의 팀원 줄처럼 "이 사람들" 을 세워 보여주는 자리에 쓴다.
     밑줄은 이름에만 선다 - 얼굴 아래까지 그으면 타일이 글자처럼 보인다.
     얼굴만 있으면 지금 들어와 있는 사람이고, 이름이 붙어 있으면 그 사람을 가리키는
     것이다(DESIGN.md 12).
  */
  ${(p) =>
    p.$face &&
    css`
      display: inline-flex;
      align-items: center;
      gap: 7px;
      vertical-align: middle;
      text-decoration: none;
      transition: transform 120ms ${EASE};

      > span:last-child {
        text-decoration: underline;
        text-decoration-color: transparent;
        text-decoration-thickness: 1px;
        text-underline-offset: 4px;
        transition: text-decoration-color 120ms ${EASE};
      }
      @media (hover: hover) {
        &:hover > span:last-child {
          text-decoration-color: currentColor;
        }
      }
      &[aria-expanded="true"] > span:last-child {
        text-decoration-color: currentColor;
      }
      &:active {
        transform: scale(0.97);
      }
    `}
`;

/* 프로필이 없는 사람(아직 가입하지 않은 팀원). 얼굴 자리와 이름만 있고 눌리지 않는다. */
export const Plain = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  vertical-align: middle;
`;

/* ─── 얼굴 ─────────────────────────────────────────────────────────────── */

/*
 * 사진이 있으면 사진, 없으면 이름 첫 글자를 사람마다 정해진 색 위에(DESIGN.md 12).
 * 원이 아니라 연속 곡선의 네모다. 이 화면의 다른 타일(팀 로고)과 같은 모양이다.
 */
export const Face = styled.span<{ $size: number; $color: string }>`
  flex: none;
  display: grid;
  place-items: center;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  overflow: hidden;
  background: ${(p) => p.$color};
  color: #fff;
  font-family: var(--f-ui);
  font-size: ${(p) => Math.round(p.$size * 0.42)}px;
  font-weight: 750;
  line-height: 1;
  user-select: none;
  ${(p) => squircle(Math.round(p.$size * 0.27))}

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

/* ─── 카드 ─────────────────────────────────────────────────────────────── */

const pop = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const rise = keyframes`
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
`;

const fade = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

/* 넓은 화면: 이름 바로 아래(자리가 없으면 위)에 뜬다. 자리는 스크립트가 정한다. */
export const Card = styled.div<{ $ready: boolean }>`
  position: fixed;
  z-index: 78;
  width: 308px;
  max-width: calc(100vw - 24px);
  padding: 18px 18px 8px;
  background: var(--sheet);
  color: var(--ink);
  font-family: var(--f-ui);
  font-size: 14.5px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: -0.012em;
  text-align: left;
  white-space: normal;
  ${squircle(20)}
  ${float}
  /* 크기를 재는 첫 그림에서는 보이지 않게 둔다. 자리가 정해진 뒤에 나타난다. */
  visibility: ${(p) => (p.$ready ? "visible" : "hidden")};
  animation: ${(p) => (p.$ready ? pop : "none")} 180ms ${EASE} both;

  @media (prefers-reduced-motion: reduce) {
    animation: ${(p) => (p.$ready ? fade : "none")} 120ms linear both;
  }
`;

/* 좁은 화면: 아래에서 올라오는 시트. */
export const Scrim = styled.div`
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(0, 0, 0, 0.38);
  animation: ${fade} 240ms ${EASE} both;
`;

export const Sheet = styled.div`
  position: fixed;
  z-index: 91;
  left: 0;
  right: 0;
  bottom: 0;
  max-height: 86dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 22px 20px calc(14px + env(safe-area-inset-bottom));
  background: var(--sheet);
  color: var(--ink);
  font-family: var(--f-ui);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: -0.012em;
  text-align: left;
  border-radius: 26px 26px 0 0;
  ${float}
  animation: ${rise} 500ms ${EASE_SHEET} both;

  @media (prefers-reduced-motion: reduce) {
    animation: ${fade} 160ms linear both;
  }
`;

export const Top = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`;

export const Who = styled.div`
  min-width: 0;

  b {
    display: block;
    font-size: 17px;
    font-weight: 750;
    letter-spacing: -0.025em;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  span {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
`;

/* 시트를 닫는 단추. 카드에는 없다(바깥을 누르거나 Esc). */
export const Close = styled.button`
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -6px -8px -6px auto;
  border-radius: 50%;
  background: var(--sunken);
  color: var(--ink);
`;

export const Facts = styled.dl`
  margin-top: 14px;
  border-top: 1px solid var(--line);

  > div {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    border-bottom: 1px solid var(--line);
  }
  dt {
    font-size: 13px;
    color: var(--ink-3);
  }
  dd {
    min-width: 0;
    padding: 9px 0;
    font-size: 14.5px;
    overflow-wrap: anywhere;
  }
  dd small {
    margin-left: 6px;
    font-size: 13px;
    color: var(--ink-3);
  }

  ${NARROW} {
    > div {
      min-height: 52px;
    }
    dd {
      font-size: 15px;
    }
  }
`;

export const Copy = styled.button`
  flex: none;
  height: 30px;
  padding: 0 11px;
  border-radius: 999px;
  background: var(--sunken);
  font-size: 12.5px;
  font-weight: 650;
  white-space: nowrap;
  transition: transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }

  ${NARROW} {
    height: 44px;
    padding: 0 14px;
    font-size: 13.5px;
  }
`;

export const More = styled.a`
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  font-size: 14px;
  font-weight: 650;

  @media (hover: hover) {
    &:hover span {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }

  ${NARROW} {
    min-height: 54px;
    font-size: 15px;
  }
`;

/* ─── 프로필 화면 ─────────────────────────────────────────────────────── */

export const Page = styled.div`
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 18px 22px 120px;

  ${WIDE} {
    padding: 108px 24px 120px;
  }
`;

export const Hero = styled.header`
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 18px;
  padding-bottom: 30px;

  ${WIDE} {
    gap: 26px;
    margin-top: 26px;
    padding-bottom: 40px;
  }
`;

export const HeroName = styled.h1`
  ${poster}
  font-size: 34px;
  line-height: 1.16;
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;

  ${WIDE} {
    font-size: 46px;
  }
`;

export const HeroLabel = styled.p`
  margin-top: 6px;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink-2);
`;

export const Section = styled.section`
  margin-top: 40px;

  ${WIDE} {
    margin-top: 52px;
  }
`;

export const SectionHead = styled.h2`
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line-strong);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;

  span {
    margin-left: 8px;
    font-size: 14px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

/* 이름표와 값이 한 줄에 놓인다. 메일 줄에는 복사 단추가 붙는다. */
export const Row = styled.div`
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  min-height: 54px;
  border-bottom: 1px solid var(--line);
  font-size: 15px;

  > span:first-child {
    font-size: 14px;
    color: var(--ink-3);
  }
  > b {
    min-width: 0;
    padding: 12px 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  > b small {
    margin-left: 8px;
    font-size: 13.5px;
    font-weight: 450;
    color: var(--ink-3);
  }
`;

export const RowLink = styled.a`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  min-height: 58px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
  font-size: 15px;

  b {
    display: block;
    font-weight: 700;
    letter-spacing: -0.02em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
  > span:last-child {
    font-size: 13.5px;
    color: var(--ink-3);
    white-space: nowrap;
  }

  /* 줄 전체가 링크다. 올리면 글이 조금 나아가고, 누르면 옅어진다(DESIGN.md 10). */
  ${rowHover}

  &:active {
    opacity: 0.72;
  }
`;

export const Back = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  margin-left: -4px;
  padding: 0 10px 0 6px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  transition:
    background-color 120ms ${EASE},
    transform 120ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
  @media (hover: hover) {
    &:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }

  /* 손가락으로 누르는 것은 48px 이상(DESIGN.md 11). */
  ${NARROW} {
    height: 48px;
  }
`;

export const Note = styled.p`
  padding: 14px 0;
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Skeleton = styled.div<{ $w?: string; $h?: number }>`
  width: ${(p) => p.$w ?? "100%"};
  height: ${(p) => p.$h ?? 14}px;
  border-radius: 6px;
  background: rgba(128, 128, 128, 0.2);
`;
