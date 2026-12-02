import styled, { css } from "styled-components";

import { EASE, NARROW, WIDE } from "./base";
import { fade as fadeIn, rise as riseIn, stagger } from "./motion";

/*
 * 댓글의 조판.
 *
 * 글 아래에 이어지는 한 구역이다. 면을 깔지 않고 가는 줄과 여백으로만 나눈다
 * (DESIGN.md 5). 사람은 이름으로만 적고 얼굴 타일을 두지 않는다(DESIGN.md 12).
 * 답글은 들여쓰기로만 구분한다 - 왼쪽에 세로 줄을 세우지 않는다.
 */

/* 댓글 구역의 바깥. 쓰는 화면에서는 그 화면이 내어 준 자리(footer)에 들어간다. */
export const Wrap = styled.div``;

/*
 * 구역 제목. 글의 항목 제목(01 이번 주의 실행과 결정)과 같은 크기다.
 *
 * 번호가 없는 제목이라 넓은 화면에서는 번호 칸(44px)만큼 들여 항목 제목의 글자
 * 시작선에 맞춘다. 좁은 화면에서는 본문이 번호 칸 없이 왼쪽 끝에서 시작하므로
 * 제목도 왼쪽 끝에 둔다 - 들여 두면 제목만 혼자 안으로 들어가 보인다.
 */
export const Head = styled.h2`
  margin-bottom: 14px;
  font-size: 19px;
  font-weight: 750;
  letter-spacing: -0.025em;

  ${WIDE} {
    padding-left: 44px;
    font-size: 21px;
  }
`;

/* 구역 제목 옆의 개수. 제목보다 가볍게 둔다. */
export const Count = styled.em`
  margin-left: 8px;
  font-style: normal;
  font-size: 15px;
  font-weight: 500;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
`;

/* 화면에는 없고 읽어 주는 프로그램에만 들리는 글자. */
export const Hidden = styled.small`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

/* 누가 보는 자리인지. 쓰기 전에 읽히도록 목록보다 위에 둔다. */
export const Lead = styled.p`
  margin-bottom: 6px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--ink-3);
  word-break: keep-all;
`;

/*
 * 댓글 목록.
 *
 * 처음 읽어 왔을 때 한 번만 위에서부터 차례로 올라온다($fresh). 그 뒤에 다시
 * 그려질 때(누가 댓글을 남기거나 지울 때)는 움직이지 않는다 - 읽고 있는 줄이
 * 발밑에서 다시 올라오면 안 된다.
 */
export const List = styled.ul<{ $fresh: boolean }>`
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  ${fadeIn()}
  ${(p) => (p.$fresh ? stagger(40, 40) : "")}
`;

export const Item = styled.li<{ $pending?: boolean }>`
  padding: 16px 0 8px;
  border-top: 1px solid var(--line);
  opacity: ${(p) => (p.$pending ? 0.55 : 1)};
  transition: opacity 240ms ${EASE};

  /* 방금 남긴 댓글. 그 자리에서 올라온다. */
  &[data-new] {
    ${riseIn()}
  }
`;

/* 답글. 들여쓰기만으로 위아래를 가른다. */
export const Replies = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0 0 0 22px;

  ${WIDE} {
    padding-left: 30px;
  }
`;

export const Reply = styled.li<{ $pending?: boolean }>`
  padding: 10px 0 2px;
  opacity: ${(p) => (p.$pending ? 0.55 : 1)};
  transition: opacity 240ms ${EASE};

  &[data-new] {
    ${riseIn()}
  }
`;

/* div 다. header 로 두면 뼈대가 그 자식들을 움직이는데, 댓글이 다시 그려질 때마다 움직이면 안 된다. */
export const Who = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink-3);

  b {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--ink);
  }
  time {
    font-variant-numeric: tabular-nums;
  }
  /* 공개된 글에 남은 팀 안의 말. 누가 보는 말인지가 읽는 데 중요해서 다른 덧말보다 한 단계 진하다. */
  em {
    font-style: normal;
    font-weight: 600;
    color: var(--ink-2);
  }
`;

/* 어느 항목에 단 말인지. 누르면 그 항목으로 올라간다. 배지가 아니라 글자다. */
export const Tag = styled.button`
  /* 줄 높이는 그대로 두고 누르는 자리만 위아래로 넓힌다. */
  margin: -8px 0;
  padding: 8px 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-2);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 3px;
`;

export const Body = styled.p`
  margin-top: 6px;
  font-size: 15.5px;
  line-height: 1.75;
  white-space: pre-wrap;
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

export const Gone = styled.p`
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--ink-3);
`;

export const Tools = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 4px;
  margin: 2px 0 0 -10px;
  min-height: 36px;
  font-size: 13.5px;
  color: var(--ink-3);

  > span {
    padding-left: 10px;
  }

  ${NARROW} {
    min-height: 48px;
  }
`;

export const Tool = styled.button<{ $strong?: boolean }>`
  height: 34px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 600;
  color: ${(p) => (p.$strong ? "var(--ink)" : "var(--ink-2)")};
  transition:
    background-color 120ms ${EASE},
    transform 120ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: var(--sunken);
    }
  }
  &:disabled {
    opacity: 0.5;
  }

  /* 손가락으로 누르는 자리는 48px 을 채운다. */
  ${NARROW} {
    height: 48px;
    padding: 0 12px;
  }
`;

/* ─── 쓰는 자리 ───────────────────────────────────────────────────────── */

export const Composer = styled.div<{ $reply?: boolean }>`
  margin-top: ${(p) => (p.$reply ? "6px" : "0")};
  padding: ${(p) => (p.$reply ? "0 0 10px" : "18px 0 0")};
  border-top: ${(p) => (p.$reply ? "0" : "1px solid var(--line)")};

  /*
     글상자는 초점을 테두리 색으로 알린다. 작업 공간의 공통 초점 테(2px, 3px 띄움)가
     그 위에 한 겹 더 서면 테가 두 줄이 된다. 공통 규칙이 더 세서 && 로 이긴다.
  */
  && textarea:focus-visible {
    outline: none;
  }
`;

export const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 12px;
  margin-top: 10px;
`;

export const Options = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;

/* 팀 사람이 공개된 글에 쓸 때만 나오는 "누가 보는가" 고르기. */
export const ScopePick = styled.div`
  width: 210px;
  max-width: 100%;
`;

export const Audience = styled.span`
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink-3);
`;

export const Buttons = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;

  /* 좁은 화면에서는 보내는 버튼이 한 줄을 채운다(DESIGN.md 11). */
  ${NARROW} {
    width: 100%;

    > :last-child {
      flex: 1;
    }
  }
`;

const pill = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  padding: 0 20px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 700;
  white-space: nowrap;
  transition: transform 120ms ${EASE}, opacity 120ms ${EASE};

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: 0.4;
  }

  ${NARROW} {
    height: 48px;
  }
`;

/*
 * 보내기. 잉크 면으로 둔다 - 주황은 화면에 주된 행동 하나(제출)에만 쓴다
 * (DESIGN.md 5).
 */
export const Send = styled.button`
  ${pill}
  background: var(--ink);
  color: var(--paper);
`;

export const Cancel = styled.button`
  ${pill}
  padding: 0 16px;
  background: var(--sunken);
  color: var(--ink);
`;

export const Bad = styled.p`
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--danger);
`;
