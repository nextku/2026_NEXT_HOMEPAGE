import Head from "next/head";
import React, { useCallback, useEffect } from "react";
import useSWR, { useSWRConfig } from "swr";

import DemodayLayout from "components/demoday/Shell";
import DeliverableSection from "components/demoday/submit/DeliverableSection";
import { MAX_TEXT, anchorOf, formatsOf, groupDeliverables, slotOf } from "components/demoday/submit/files";
import StaffBoard from "components/demoday/submit/StaffBoard";
import { CountUp } from "components/demoday/ui/Motion";
import { useDemoday, useOverview } from "lib/demoday/context";
import { memberLine, teamName } from "lib/demoday/labels";
import { koDateTime } from "lib/demoday/time";
import type { Overview, Submission } from "lib/demoday/types";
import * as D from "styles/demoday/doc";
import { Line } from "styles/demoday/shell";
import * as S from "styles/demoday/submit";

/**
 * 제출물.
 *
 * 발표 전에 팀마다 내는 파일(로고, X배너, 발표 자료)을 올리는 곳이다.
 *
 * 보는 사람에 따라 두 가지가 나온다. 팀원에게는 자기 팀이 낼 것이 한 가지씩
 * 구역으로 놓이고, 운영진에게는 모든 팀의 현황이 표로 놓인다. 팀에 속한 운영진은
 * 둘 다 본다 - 자기 팀 것을 내는 일이 먼저라 그것이 위에 온다.
 *
 * 머리가 "몇 가지 가운데 몇 가지를 냈는가" 를 먼저 말한다. 이 화면에 다시 오는
 * 까닭은 대개 무엇이 남았는지 보려는 것이다. 팀 로고는 세 가지 형태(심볼 ·
 * 워드마크 · 조합형)를 한 묶음으로 받는다.
 */
const KEY = "dd/submissions";

export default function SubmitPage() {
  const { data } = useOverview();

  return (
    <D.Page aria-busy={!data}>
      <Head>
        <title>제출물 | NEXT</title>
      </Head>
      {data ? <Loaded data={data} /> : <Loading />}
      <D.DockSpace />
    </D.Page>
  );
}

SubmitPage.getLayout = (page: React.ReactElement) => <DemodayLayout>{page}</DemodayLayout>;

function Loaded({ data }: { data: Overview }) {
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const { viewer, teams, deliverables, people } = data;
  const team = teams.find((t) => t.id === viewer.teamId);
  const allowed = !!team || viewer.isAdmin;

  // 서버가 볼 수 있는 것만 돌려준다: 팀원에게는 자기 팀 것, 운영진에게는 전부.
  const { data: submissions, error } = useSWR(allowed ? KEY : null, () => store.submissions());

  /*
     구역 밖에 떨어뜨린 파일을 브라우저가 열어 버리지 않게 한다. 파일을 끌어다
     놓는 화면에서 조금 빗나갔다고 쓰던 화면이 통째로 그 파일로 바뀌면 안 된다.
     구역 안에 놓은 것은 구역이 먼저 받고 여기까지 올라오지 않는다.
  */
  useEffect(() => {
    if (!team) return;
    const stop = (e: DragEvent) => {
      if (Array.from(e.dataTransfer?.types ?? []).includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, [team]);

  const onAdded = useCallback(
    (added: Submission) => {
      // 올린 것을 바로 맨 위에 놓고, 뒤에서 한 번 더 읽어 서버의 값으로 맞춘다.
      void mutate(
        KEY,
        (list: Submission[] | undefined) => [added, ...(list ?? []).filter((s) => s.id !== added.id)],
        { revalidate: true },
      );
    },
    [mutate],
  );

  // 새것부터. 가장 위의 것이 그 팀의 지금 제출본이다.
  const sorted = (submissions ?? [])
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  useAnchor(!!submissions);

  const groups = groupDeliverables(deliverables);
  const mineOf = (deliverableId: string) =>
    team ? sorted.filter((s) => s.deliverableId === deliverableId && s.teamId === team.id) : [];
  // 낸 파일 수. 로고의 세 가지는 따로 센다 - 하나만 내고 다 낸 줄 알면 안 된다.
  const done = deliverables.filter((d) => mineOf(d.id).length > 0).length;
  const noDue = deliverables.every((d) => !d.dueAt);

  return (
    <>
      <D.Head>
        {team && (
          <D.Kicker>
            {teamName(team)}
            {team.name ? ` · ${memberLine(team)}` : ""}
          </D.Kicker>
        )}
        <D.Title>제출물</D.Title>
        {team && submissions && deliverables.length > 0 && (
          <S.Progress>
            {deliverables.length}개 중 <CountUp value={done} />개 제출
            {noDue && <span> · 마감은 추후 안내합니다</span>}
          </S.Progress>
        )}
        {/* 볼 것이 없는 사람에게는 설명을 붙이지 않는다. 아래 안내 한 줄이 전부다. */}
        {allowed && (
          <D.Meta>
            {team
              ? "발표 전에 팀마다 냅니다. 다시 올리면 새 파일이 제출본이 되고, 앞서 올린 파일은 기록으로 남습니다."
              : "발표 전에 팀마다 내는 파일입니다. 팀이 올리면 여기에 바로 보입니다."}
          </D.Meta>
        )}
      </D.Head>

      {!allowed && (
        <D.Notice>
          팀에 속한 학회원과 운영진이 보는 화면입니다. 팀 배정이 빠져 있다면 운영진에게 알려
          주세요.
        </D.Notice>
      )}

      {error && (
        <D.Notice $bad>
          {error instanceof Error ? error.message : "제출물을 불러오지 못했습니다."}
        </D.Notice>
      )}

      {allowed && !submissions && !error && <Rows />}

      {team &&
        submissions &&
        (deliverables.length === 0 ? (
          <D.Notice>아직 낼 것이 정해지지 않았습니다.</D.Notice>
        ) : (
          <S.Sections>
            {groups.map((g) => {
              // 묶음에 하나뿐이면(0031 적용 전의 로고, X배너, 발표 자료) 구역 하나다.
              if (g.items.length === 1) {
                const d = g.items[0];
                return (
                  <DeliverableSection
                    key={g.key}
                    anchor={anchorOf(g)}
                    deliverable={d}
                    team={team}
                    items={mineOf(d.id)}
                    people={people}
                    onAdded={onAdded}
                  />
                );
              }
              const sent = g.items.filter((d) => mineOf(d.id).length > 0).length;
              const due = g.items.find((d) => d.dueAt)?.dueAt;
              const formats = formatsOf(g.items[0]);
              return (
                <S.Group key={g.key} id={anchorOf(g)} aria-labelledby={`group-${g.key}`}>
                  <S.DeliverHead>
                    <h2 id={`group-${g.key}`}>{g.title}</h2>
                    <S.Due $near={false}>
                      {g.items.length}가지 중 {sent}가지 제출
                      {due ? ` · ${koDateTime(due)}까지` : ""}
                    </S.Due>
                  </S.DeliverHead>
                  <S.About>
                    쓰이는 자리마다 필요한 형태가 달라 세 가지로 받습니다. 모두 배경이 투명한
                    파일로 올려 주세요.
                  </S.About>
                  <S.Formats>
                    {formats ? `${formats} 파일 · ` : ""}
                    {MAX_TEXT} 까지
                  </S.Formats>
                  <S.Slots>
                    {g.items.map((d) => (
                      <DeliverableSection
                        key={d.id}
                        slot={slotOf(d, false)}
                        deliverable={d}
                        team={team}
                        items={mineOf(d.id)}
                        people={people}
                        onAdded={onAdded}
                      />
                    ))}
                  </S.Slots>
                </S.Group>
              );
            })}
          </S.Sections>
        ))}

      {viewer.isAdmin && submissions && deliverables.length > 0 && (
        <StaffBoard
          teams={teams}
          deliverables={deliverables}
          submissions={sorted}
          first={!team}
        />
      )}
    </>
  );
}

function Loading() {
  return (
    <>
      <D.Head>
        <D.Title>제출물</D.Title>
      </D.Head>
      <Rows />
    </>
  );
}

/**
 * 닻(#deliver-logo)을 달고 왔으면 그 구역으로 내려간다. 구역은 제출물을 다 읽은
 * 뒤에 그려지므로 브라우저가 스스로 찾지 못한다.
 */
function useAnchor(ready: boolean) {
  useEffect(() => {
    if (!ready || !window.location.hash) return;
    const el = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }, [ready]);
}

/** 구역 모양의 자리 표시. 제목 줄, 설명 두 줄, 버튼 자리까지 실제와 같은 곳에 둔다. */
function Rows() {
  return (
    <div aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ padding: "28px 0 34px", borderTop: "1px solid var(--line)" }}>
          <Line $w="120px" $h={20} />
          <Line $w="78%" $h={15} style={{ marginTop: 14 }} />
          <Line $w="40%" $h={13} style={{ marginTop: 10 }} />
          <Line $w="132px" $h={46} style={{ marginTop: 26 }} />
        </div>
      ))}
    </div>
  );
}
