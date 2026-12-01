import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";

import * as S from "styles/demoday/people";

import Face from "./Face";

/**
 * 프로필 카드의 속. 넓은 화면의 뜨는 카드와 좁은 화면의 시트가 같이 쓴다.
 *
 * 메일과 학과는 승인된 학회원끼리만 보는 값이고(0030), 아직 못 받았으면 그 줄을
 * 그리지 않는다. "없음" 이라고 적지 않는다 - 없는 것이 아니라 모르는 것이다.
 */
export type CardPerson = {
  id: string;
  name: string;
  label: string | null;
  email?: string | null;
  department?: string | null;
  avatarUrl?: string | null;
};

export type CardTeam = { name: string; isLead: boolean } | null;

type Props = {
  person: CardPerson;
  team: CardTeam;
  /** 프로필 화면의 주소. */
  href: string;
  /** 시트일 때 머리 오른쪽에 놓는 닫기 단추. */
  close?: React.ReactNode;
  /** 열릴 때 초점을 받을 곳을 알려준다(자판으로 연 경우). */
  moreRef?: React.Ref<HTMLAnchorElement>;
};

export default function PersonCard({ person, team, href, close, moreRef }: Props) {
  return (
    <>
      <S.Top>
        <Face id={person.id} name={person.name} src={person.avatarUrl} />
        <S.Who>
          <b>{person.name}</b>
          {person.label && <span>{person.label}</span>}
        </S.Who>
        {close}
      </S.Top>

      <S.Facts>
        {person.department && (
          <div>
            <dt>학과</dt>
            <dd>{person.department}</dd>
          </div>
        )}
        {person.email && (
          <div>
            <dt>메일</dt>
            <dd>{person.email}</dd>
            <CopyButton text={person.email} />
          </div>
        )}
        {team && (
          <div>
            <dt>팀</dt>
            <dd>
              {team.name}
              {team.isLead && <small>팀장</small>}
            </dd>
          </div>
        )}
      </S.Facts>

      <Link href={href} passHref legacyBehavior>
        <S.More ref={moreRef}>
          <span>프로필 보기</span>
          <ArrowRight size={16} weight="bold" />
        </S.More>
      </Link>
    </>
  );
}

/**
 * 메일 복사.
 *
 * 복사가 됐는지는 단추의 글자로 알린다. 따로 뜨는 알림을 쓰지 않는다(DESIGN.md 10).
 * 브라우저가 막으면(권한, 보안 연결 아님) 그렇게 말한다 - 조용히 실패하면 붙여넣은
 * 뒤에야 안다.
 */
export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
    setState(ok ? "done" : "failed");
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <S.Copy type="button" onClick={copy} aria-live="polite">
      {state === "done" ? "복사했습니다" : state === "failed" ? "복사하지 못했습니다" : "복사"}
    </S.Copy>
  );
}
