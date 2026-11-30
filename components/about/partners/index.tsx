import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import * as A from "styles/activities/shared";
import * as S from "styles/about/components/partners/style";
import { Partners as PartnersItems } from "constants/partners";

/**
 * 파트너.
 *
 * Achievement 와 같은 격자를 쓴다. 이전에는 로고를 원본 크기로 늘어놓아
 * 마지막 줄이 어색하게 남고 크기가 요동쳤다.
 *
 * 로고 아래에는 함께 하는 일과 문의를 둔다. 문의는 메일 주소 하나다. 사이트에서
 * 바로 보내는 양식을 두지 않은 이유는 두 가지다. 이름과 연락처를 받으면
 * 개인정보처리방침(pages/privacy)의 수집 항목이 늘고, 메일 발송 한도를 지원 접수
 * 확인 메일(lib/mail)과 나눠 쓰게 된다.
 */

const MAIL = "nextku.contact@gmail.com";

/** 메일 링크를 누르면 제목과 적을 항목이 미리 들어간 새 메일이 열린다. */
const MAIL_HREF =
  `mailto:${MAIL}` +
  `?subject=${encodeURIComponent("[NEXT 제휴·후원 문의] ")}` +
  `&body=${encodeURIComponent(
    [
      "회사·단체:",
      "담당자:",
      "함께 하고 싶은 일:",
      "NEXT를 알게 된 경로:",
      "",
    ].join("\n"),
  )}`;

/**
 * 함께 하는 일. 15기(2026년 2학기)에 실제로 한 것만 적는다.
 * 내용의 출처는 constants/season.ts 와 데모데이 탭이다. 기수가 바뀌면 여기도 고친다.
 */
const WAYS: { name: string; body: string }[] = [
  {
    name: "기업과제",
    body: "회사가 실제 과제를 내고, 학회원이 팀으로 일주일 동안 풀어 발표합니다. 15기에는 래티스와 테르밋이 과제를 냈고 발표 뒤에 직접 피드백을 줬습니다.",
  },
  {
    name: "연사 강연",
    body: "세션 시간에 창업가를 모셔 강연을 듣습니다. 15기에는 Sume, BZCF, Fountain, 도르, OptimizerAI 대표님이 오셨습니다.",
  },
  {
    name: "해커톤",
    body: "15기는 연세대 창업학회 VERY와 무박 2일 연합 해커톤을 열었습니다. 12팀이 참가했고 한빛미디어, JetBrains, AWS를 비롯한 15곳이 파트너로 함께했습니다. 심사는 래티스, Sume, AWS에서 맡았습니다.",
  },
  {
    name: "데모데이",
    body: "한 기수의 마지막에 팀이 만든 서비스를 벤처캐피털 심사위원 앞에서 발표합니다. 지금까지 베이스벤처스, 퓨처플레이, 블루포인트파트너스, 매쉬업벤처스 등이 심사에 참여했습니다.",
  },
];

export default function Partners() {
  const [copied, setCopied] = useState(false);
  const mailRef = useRef<HTMLAnchorElement | null>(null);

  // 복사했다는 표시는 잠깐만 보여주고 되돌린다.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MAIL);
      setCopied(true);
      return;
    } catch {
      // 권한이 없거나 오래된 브라우저다. 아래의 옛 방식으로 한 번 더 해 본다.
    }

    const field = document.createElement("textarea");
    field.value = MAIL;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {
      /* 아래에서 처리한다 */
    }
    document.body.removeChild(field);

    if (done) {
      setCopied(true);
      return;
    }
    // 둘 다 막힌 환경이다. 주소를 선택해 둬서 바로 복사할 수 있게 한다.
    if (mailRef.current) {
      window.getSelection()?.selectAllChildren(mailRef.current);
    }
  };

  return (
    <A.Section className="mount">
      <A.Intro>
        <h2>함께해주시는 분들</h2>
        <p>
          교내 창업지원단체와 교육 기업, 그리고 다양한 VC와 긴밀하게 협력하고
          있습니다. 협업 문의는 <a href={MAIL_HREF}>{MAIL}</a>
          으로 부탁드립니다.
        </p>
      </A.Intro>

      <A.LogoGrid>
        {PartnersItems.map(({ name, label, src }) => (
          <A.LogoCell key={name}>
            <Image
              src={src}
              alt={label}
              fill
              sizes="(max-width: 36rem) 45vw, 240px"
              style={{ objectFit: "contain" }}
            />
          </A.LogoCell>
        ))}
      </A.LogoGrid>

      <S.Block>
        <S.BlockTitle>함께 하는 일</S.BlockTitle>
        <S.Ways>
          {WAYS.map(({ name, body }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{body}</dd>
            </div>
          ))}
        </S.Ways>
        <S.Note>
          15기 활동은 <Link href="/activities/archive">Archive</Link>에 사진과
          함께 있습니다.
        </S.Note>
      </S.Block>

      {/* 홈과 FAQ 에서 이 자리로 바로 온다(/about/partners#contact). */}
      <S.Block id="contact">
        <S.BlockTitle>제휴·후원 문의</S.BlockTitle>
        <S.Lead>
          함께 하고 싶은 일이 있으면 메일로 알려 주세요. 회사와 담당자, 하려는
          일을 적어 주시면 임원진이 확인하고 답장드립니다.
        </S.Lead>
        <S.MailRow>
          <S.Mail ref={mailRef} href={MAIL_HREF}>
            {MAIL}
          </S.Mail>
          <S.Copy type="button" onClick={copy} aria-live="polite">
            <span>{copied ? "복사했습니다" : "주소 복사"}</span>
          </S.Copy>
        </S.MailRow>
      </S.Block>
    </A.Section>
  );
}
