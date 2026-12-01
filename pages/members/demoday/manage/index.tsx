import Head from "next/head";
import Link from "next/link";
import React, { useEffect, useState } from "react";

import Mail from "components/demoday/manage/Mail";
import Penalties from "components/demoday/manage/Penalties";
import Roster from "components/demoday/manage/Roster";
import Rounds, { type RoundEdit } from "components/demoday/manage/Rounds";
import Scoring from "components/demoday/manage/Scoring";
import DemodayLayout from "components/demoday/Shell";
import { useLink, useNow, useOverview } from "lib/demoday/context";
import { penaltyOf } from "lib/demoday/review";
import { koDateTime, phaseOf } from "lib/demoday/time";
import type { Overview } from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import * as S from "styles/demoday/manage";
import { Line } from "styles/demoday/shell";

/**
 * 운영.
 *
 * 운영진이 데모데이 준비 기간을 굴리는 데 쓰는 설정을 한 화면에 모았다. 여러
 * 화면으로 나누지 않은 이유는 이 값들이 서로 물려 있기 때문이다 - 마감을 옮기면
 * 알림이 옮겨지고, 감점 규칙을 바꾸면 감점 목록이 달라진다.
 *
 * 이 화면을 여는 까닭은 대개 넷 가운데 하나다: 마감을 옮긴다, 평가자를 정한다,
 * 메일이 나갔는지 본다, 감점을 빼 준다. 순서는 그 빈도와 급한 정도를 따른다.
 *   지금 챙길 것   안 하면 탈이 나는 것만. 없으면 그리지 않는다
 *   회차           마감 · 평가자 · 공개 방식을 회차 하나에 한 덩어리로
 *   감점           마감이 지날 때마다 들여다보는 것
 *   알림 메일      보낼 것과 보낸 것, 그 아래에 보내는 때
 *   점수 규칙      시즌에 한 번 정하면 끝나는 것
 *   팀 가입        챙길 사람이 있는 팀만
 *
 * 운영진만 본다. 서버도 운영진의 요청만 받아 주므로(RLS), 여기서 가리는 것은
 * 못 쓰는 손잡이를 보여주지 않기 위해서다.
 */
const SECTIONS = [
  { id: "rounds", label: "회차" },
  { id: "penalties", label: "감점" },
  { id: "mail", label: "알림 메일" },
  { id: "scoring", label: "점수 규칙" },
  { id: "teams", label: "팀 가입" },
];

export default function ManagePage() {
  const { data, error } = useOverview();
  // 열려 있는 손잡이. "지금 챙길 것" 에서도 열 수 있어야 해서 여기서 쥔다.
  const [editing, setEditing] = useState<RoundEdit>(null);
  const ready = !!data?.viewer.isAdmin;
  const active = useSpy(ready);

  return (
    <D.Page aria-busy={!data && !error}>
      <Head>
        <title>운영 | NEXT</title>
      </Head>
      <D.Head>
        <D.Kicker>데모데이</D.Kicker>
        <D.Title>운영</D.Title>
      </D.Head>

      {!data ? (
        error ? (
          <D.Notice $bad>
            {error instanceof Error ? error.message : "불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요."}
          </D.Notice>
        ) : (
          <Skeleton />
        )
      ) : !data.viewer.isAdmin ? (
        <D.Notice>운영진만 보는 화면입니다.</D.Notice>
      ) : (
        <>
          <S.Rail aria-label="설정 묶음">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>
                {s.label}
              </a>
            ))}
          </S.Rail>
          <S.Index aria-label="설정 묶음">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.label}
              </a>
            ))}
          </S.Index>

          <Todo data={data} setEditing={setEditing} />
          <Rounds data={data} editing={editing} setEditing={setEditing} />
          <Penalties data={data} />
          <Mail data={data} />
          <Scoring data={data} />
          <Roster data={data} />
        </>
      )}
      <D.DockSpace />
    </D.Page>
  );
}

ManagePage.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

/**
 * 지금 챙길 것.
 *
 * 자료만 보고 알 수 있는 것 가운데, 운영진이 손을 대야 하는 것만 고른다. 줄마다
 * 그 일을 하는 길이 하나 붙는다 - 읽고 나서 어디로 가야 하는지 다시 찾게 하지 않는다.
 */
function Todo({ data, setEditing }: { data: Overview; setEditing: (edit: RoundEdit) => void }) {
  const now = useNow();
  const link = useLink();
  const rounds = data.rounds.slice().sort((a, b) => a.number - b.number);

  const items: { key: string; title: string; note: string; action: React.ReactNode }[] = [];

  for (const round of rounds) {
    const phase = phaseOf(round, rounds, now);
    if (phase !== "review" && phase !== "writing") continue;

    if (round.evaluatorIds.length === 0) {
      items.push({
        key: `judges-${round.id}`,
        title: `${round.number}회차 평가자가 없습니다`,
        note:
          phase === "review"
            ? "마감이 지났습니다. 평가자를 정해야 평가가 열립니다."
            : `${koDateTime(round.dueAt)} 마감 전에 정해 두면 마감과 함께 평가가 열립니다.`,
        action: (
          <S.Act
            type="button"
            onClick={() => {
              setEditing({ id: round.id, kind: "judges" });
              // 줄이 열린 뒤에 그 줄로 간다.
              window.requestAnimationFrame(() =>
                document.getElementById(`round-${round.number}`)?.scrollIntoView({
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "auto"
                    : "smooth",
                  block: "start",
                }),
              );
            }}
          >
            정하기
          </S.Act>
        ),
      });
    } else if (phase === "review") {
      items.push({
        key: `review-${round.id}`,
        title: `${round.number}회차를 평가하고 있습니다`,
        note: "어디까지 됐는지 보고 공개하는 것은 평가 화면에서 합니다.",
        action: (
          <Link href={link(`/members/demoday/review?round=${round.number}`)} passHref legacyBehavior>
            <S.Act as="a">평가 화면</S.Act>
          </Link>
        ),
      });
    }
  }

  const live = data.board.filter((b) => {
    const round = rounds.find((r) => r.id === b.roundId);
    if (!round || round.publishedAt || b.status !== "submitted") return false;
    return penaltyOf(b, data.season).total > 0;
  }).length;
  if (live > 0) {
    items.push({
      key: "penalties",
      title: `감점 ${live}개가 점수에서 빠지고 있습니다`,
      note: "지각 제출과 마감 뒤 수정입니다. 사정이 있는 글은 빼 줄 수 있습니다.",
      action: (
        <S.Act as="a" href="#penalties">
          감점 보기
        </S.Act>
      ),
    });
  }

  const waiting = data.teams.flatMap((t) => t.members).filter((m) => !m.profileId).length;
  if (waiting > 0) {
    items.push({
      key: "waiting",
      title: `팀원 ${waiting}명이 아직 가입하지 않았습니다`,
      note: "가입하지 않으면 자기 팀 글을 열 수 없습니다.",
      action: (
        <S.Act as="a" href="#teams">
          누구인지 보기
        </S.Act>
      ),
    });
  }

  if (items.length === 0) return null;

  return (
    <S.Todo aria-labelledby="h-todo">
      <S.Head id="h-todo">지금 챙길 것</S.Head>
      {items.map((item) => (
        <S.TodoRow key={item.key}>
          <span>
            <b>{item.title}</b>
            <small>{item.note}</small>
          </span>
          {item.action}
        </S.TodoRow>
      ))}
    </S.Todo>
  );
}

/**
 * 지금 보고 있는 묶음.
 *
 * 화면 위쪽 3할 지점을 지난 마지막 묶음을 고른다. 스크롤할 때마다 재지 않고
 * 한 프레임에 한 번만 잰다.
 */
function useSpy(ready: boolean) {
  const [active, setActive] = useState(SECTIONS[0].id);

  useEffect(() => {
    if (!ready) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current = SECTIONS[0].id;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      // 맨 아래까지 내려왔으면 마지막 묶음이다(짧은 묶음은 3할 선에 닿지 못한다).
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = SECTIONS[SECTIONS.length - 1].id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ready]);

  return active;
}

/** 자리 표시. 묶음의 머리와 줄을 실제와 같은 간격으로 둔다. */
function Skeleton() {
  return (
    <div aria-busy="true">
      {[0, 1].map((k) => (
        <S.Section key={k} style={k === 0 ? { marginTop: 0 } : undefined}>
          <Line $w="120px" $h={19} />
          {[0, 1, 2].map((i) => (
            <S.Row key={i} style={i === 0 ? { marginTop: 13 } : undefined}>
              <Line $w="30px" $h={24} />
              <span>
                <Line $w={`${52 - i * 6}%`} $h={15} />
                <Line $w={`${38 + i * 5}%`} $h={13} style={{ marginTop: 8 }} />
              </span>
            </S.Row>
          ))}
        </S.Section>
      ))}
    </div>
  );
}
