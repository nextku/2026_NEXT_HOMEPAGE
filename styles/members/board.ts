import styled, { css } from "styled-components";

import { EASE, NARROW, WIDE, poster, squircle } from "styles/demoday/base";
import { DUR, press, rise, rowHover } from "styles/demoday/motion";

import { NO_RAIL, enter, keepPill, reach } from "./ui";

/*
 * 게시판의 조판: 목록, 글, 댓글, 글쓰기.
 *
 * 목록은 표가 아니라 글줄이다. 한 줄에 제목, 한 줄 요약, 누가 언제 썼는지.
 * 판 이름이나 고정 표시는 색 알약으로 만들지 않고 글자의 무게로만 가른다
 * (DESIGN.md 5: 상태는 면의 무게로). 줄 사이는 가는 줄 하나다.
 */

/* ─── 목록 ────────────────────────────────────────────────────────────── */

export const Feed = styled.div<{ $busy?: boolean }>`
  /* 오래 걸릴 때만 흐려진다. 금방 오는 것까지 흐리면 그것이 깜빡임이 된다. */
  opacity: ${(p) => (p.$busy ? 0.5 : 1)};
  transition: opacity 180ms ${EASE};

  ${NO_RAIL} {
    margin-top: 20px;
    border-top: 1px solid var(--line-strong);
  }

  ${enter}
`;

/*
 * 글 한 줄. 줄 전체가 링크다. 올리면 글이 조금 나아가고 끝에 화살표가 나타나며,
 * 누르면 눌린다(DESIGN.md 10). 밑줄은 긋지 않는다 - 움직임이 이미 "누를 수 있다"
 * 를 말한다.
 */
export const Item = styled.a`
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 19px 0 20px;
  border-bottom: 1px solid var(--line);
  ${press}
  ${rowHover}

  ${NARROW} {
    gap: 14px;
    padding: 17px 0 18px;

    [data-go] {
      display: none;
    }
  }
`;

export const ItemGo = styled.span`
  flex: none;
  display: grid;
  place-items: center;
  width: 24px;
  color: var(--ink-2);
`;

export const ItemText = styled.div`
  flex: 1;
  min-width: 0;

  h2 {
    font-size: 17.5px;
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: -0.025em;
    word-break: keep-all;
    /* 긴 제목은 두 줄까지. 그 이상은 목록의 리듬을 깬다. */
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  p {
    margin-top: 4px;
    font-size: 14.5px;
    line-height: 1.6;
    color: var(--ink-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

/*
 * 제목 위의 한 줄: 고정인지, 어느 판인지, 어느 회사인지, 언제까지인지.
 * 글자뿐이다. 굵은 잉크는 읽는 사람이 먼저 알아야 하는 것(고정, 마감)에만 쓴다.
 */
export const ItemOver = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0 10px;
  margin-bottom: 4px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-3);

  b {
    font-weight: 700;
    color: var(--ink);
  }
`;

/*
 * 제목 아래의 한 줄. 누가 언제 썼는지가 먼저, 반응(댓글, 좋아요)은 그 뒤에 옅게.
 * 조회수는 목록에 두지 않는다 - 글을 고르는 데 쓰이지 않고 줄만 길어진다.
 */
export const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;

  b {
    font-weight: 600;
    color: var(--ink-2);
  }
`;

export const Thumb = styled.div`
  flex: none;
  width: 84px;
  height: 84px;
  overflow: hidden;
  background: var(--sunken);
  ${squircle(14)}

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  ${NARROW} {
    width: 68px;
    height: 68px;
  }
`;

/* 글이 없는 판. 무엇을 하면 되는지 한 줄과 그 일을 하는 단추. */
export const Blank = styled.div`
  display: grid;
  justify-items: start;
  gap: 16px;
  padding: 40px 0 8px;

  p {
    font-size: 15.5px;
    line-height: 1.6;
    color: var(--ink-2);
  }
`;

/* ─── 글 ──────────────────────────────────────────────────────────────── */

export const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
`;

export const PostHead = styled.header`
  margin-top: 14px;
  padding-bottom: 26px;
  border-bottom: 1px solid var(--line);

  ${WIDE} {
    margin-top: 22px;
    padding-bottom: 32px;
  }

  > p {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ink-2);
  }
  > h1 {
    ${poster}
    margin-top: 8px;
    font-size: 30px;
    line-height: 1.24;
    letter-spacing: -0.04em;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }

  ${WIDE} {
    > h1 {
      font-size: 42px;
    }
  }
`;

/*
 * 채용 글의 회사와 마감. 이 글을 읽을지 말지를 정하는 사실이라 글쓴이 줄보다
 * 위에, 본문 글자 크기로 둔다. 상자나 색 알약으로 만들지 않는다.
 */
export const PostFacts = styled.p`
  && {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    margin-top: 14px;
    font-size: 16px;
    font-weight: 650;
    color: var(--ink);
  }

  span {
    font-weight: 500;
    color: var(--ink-3);
  }
`;

/* 누가 언제 썼는지. 이름을 누르면 그 사람의 프로필로 간다. */
export const Byline = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  margin-top: 16px;
  font-size: 14px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
`;

export const Author = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 32px;
  font-weight: 650;
  color: var(--ink);
  ${press}

  b {
    font-weight: inherit;
    text-decoration: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
    transition: text-decoration-color ${DUR.hover}ms ${EASE};
  }
  @media (hover: hover) {
    &:hover b {
      text-decoration-color: currentColor;
    }
  }

  ${NARROW} {
    min-height: 44px;
  }
  ${reach}
`;

export const PostBody = styled.div`
  padding: 30px 0 8px;

  ${WIDE} {
    padding: 36px 0 12px;
  }
`;

/* 좋아요. 누른 것은 잉크로 찬다. 색을 따로 쓰지 않는다. */
export const Like = styled.button<{ $on: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 18px 0 15px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$on ? "var(--paper)" : "var(--ink)")};
  background: ${(p) => (p.$on ? "var(--ink)" : "var(--sunken)")};
  transition:
    transform ${DUR.press}ms ${EASE},
    background-color ${DUR.pop}ms ${EASE},
    color ${DUR.pop}ms ${EASE};

  &:active {
    transform: scale(0.97);
  }
  ${reach}
  ${keepPill}
`;

/* ─── 댓글 ────────────────────────────────────────────────────────────── */

export const Block = styled.section`
  margin-top: 44px;

  ${WIDE} {
    margin-top: 56px;
  }
`;

/*
 * 댓글 한 덩이. 이름과 때가 한 줄, 그 줄의 오른쪽 끝에 답글과 지우기가 있다.
 * 예전에는 답글 단추가 댓글마다 한 줄을 따로 차지해서, 드물게 누르는 것이 글보다
 * 자리를 더 썼다.
 */
export const Comment = styled.div<{ $reply: boolean }>`
  padding: 12px 0 16px;
  border-bottom: 1px solid var(--line);

  ${(p) =>
    p.$reply &&
    css`
      margin-top: 14px;
      padding: 10px 0 0 22px;
      border-bottom: 0;
      border-top: 1px solid var(--line);
    `}

  /* 방금 올라온 댓글은 아래에서 올라오며 나타난다. 누른 결과가 어디에 생겼는지 보인다. */
  &[data-new] {
    ${rise()}
  }

  > header {
    display: flex;
    align-items: center;
    gap: 0 10px;
    min-height: 36px;
    font-size: 13.5px;
    color: var(--ink-3);
  }
  > header a {
    font-size: 14.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
    transition: text-decoration-color ${DUR.hover}ms ${EASE};
  }
  @media (hover: hover) {
    > header a:hover {
      text-decoration-color: currentColor;
    }
  }
  > p {
    margin-top: 2px;
    font-size: 15.5px;
    line-height: 1.7;
    white-space: pre-wrap;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
  > p.gone {
    padding: 8px 0 0;
    color: var(--ink-3);
  }

  ${NARROW} {
    > header {
      min-height: 44px;
    }
  }
`;

export const CommentActions = styled.span`
  display: inline-flex;
  gap: 2px;
  margin: 0 -10px 0 auto;

  button {
    height: 34px;
    padding: 0 10px;
    border-radius: 999px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink-2);
    transition:
      transform ${DUR.press}ms ${EASE},
      background-color ${DUR.hover}ms ${EASE},
      color ${DUR.hover}ms ${EASE};
  }
  button:active {
    transform: scale(0.97);
  }
  button:focus-visible {
    border-radius: 999px;
  }
  button[aria-pressed="true"] {
    color: var(--ink);
    background: var(--sunken);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--sunken);
      color: var(--ink);
    }
  }

  ${NARROW} {
    button {
      height: 44px;
      padding: 0 12px;
    }
  }
`;

/*
 * 댓글 칸의 글상자는 데모데이의 것(ui/GrowText)이다. 전역 초점 규칙이 그 모서리를
 * 2px 로 바꿔, 누르는 순간 칸이 네모가 됐다. 여기서 모서리를 다시 적는다.
 */
const keepBox = css`
  && textarea:focus,
  && textarea:focus-visible {
    ${squircle(12)}
  }
`;

export const CommentForm = styled.form`
  display: grid;
  gap: 12px;
  margin-top: 22px;
  ${keepBox}
`;

/* 댓글 바로 아래에 열리는 답글 칸. 누른 자리에서 열려야 무엇에 다는 답인지 보인다. */
export const ReplyForm = styled.form`
  display: grid;
  gap: 10px;
  margin-top: 12px;
  padding-left: 22px;
  ${rise()}
  ${keepBox}
`;

/* ─── 글쓰기 ──────────────────────────────────────────────────────────── */

/*
 * 어디에 올릴지, 그리고 채용 글이면 회사와 마감. 제목과 본문이 이 화면의 일이고
 * 이것들은 설정이라, 이름표와 값을 한 줄에 놓아 자리를 덜 쓴다.
 */
export const WriteMeta = styled.div`
  display: grid;
  gap: 14px;
  margin-top: 12px;

  ${WIDE} {
    margin-top: 20px;
  }
`;

export const WritePick = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;

  > span {
    font-size: 14px;
    font-weight: 650;
    color: var(--ink-2);
  }
`;

/* 회사와 마감은 좁은 화면에서도 한 줄에 선다. 마감은 열 글자라 좁아도 된다. */
export const WriteFacts = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 148px;
  align-items: start;
  gap: 12px;
  max-width: 520px;
  ${rise()}
`;

/* 제목 칸. 본문의 큰 제목과 같은 글자로 적는다 - 쓰는 중에도 결과가 보이게. */
export const TitleInput = styled.textarea`
  display: block;
  width: 100%;
  margin-top: 22px;
  border: 0;
  outline: none;
  resize: none;
  overflow: hidden;
  background: none;
  color: var(--ink);
  ${poster}
  font-size: 30px;
  line-height: 1.24;
  letter-spacing: -0.04em;
  word-break: keep-all;

  &::placeholder {
    color: var(--ink-3);
    opacity: 0.55;
  }
  /* 제목 칸은 테두리가 없다. 커서가 곧 초점 표시다(공통 초점 고리를 끈다). */
  &&&:focus,
  &&&:focus-visible {
    outline: none;
  }

  ${WIDE} {
    font-size: 42px;
  }
`;
