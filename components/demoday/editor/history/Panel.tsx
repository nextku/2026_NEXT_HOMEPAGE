import { FileText } from "@phosphor-icons/react/dist/csr/FileText";
import { FlagBanner } from "@phosphor-icons/react/dist/csr/FlagBanner";
import { X } from "@phosphor-icons/react/dist/csr/X";
import React, { useEffect, useRef, useState } from "react";

import Face from "components/demoday/people/Face";
import type { Person, Round, Season } from "lib/demoday/types";
import * as H from "styles/demoday/history";
import { Line } from "styles/demoday/shell";

import { isDocked, type HistoryState } from "./state";
import { KIND, useVersions, when } from "./useVersions";

/**
 * 버전 목록.
 *
 * 글 옆에 선다. 맨 위는 "지금 글" 이고 그 아래로 새것부터 버전이 놓인다. 하나를
 * 고르면 글의 자리에 그 버전이 들어온다(View.tsx). 목록은 그대로 서 있어서
 * 버전 사이를 오가며 볼 수 있다.
 *
 * 이 화면의 쓰임은 하나다: 마감 뒤에 무엇을 고쳤는지 누구나 확인하는 것.
 * 그래서 목록에서 마감 시점과 그 뒤의 수정이 한눈에 갈린다.
 *
 * 줄마다 그 버전을 남긴 사람의 얼굴이 앞에 선다. 사람이 남긴 것이 아닌 줄("지금 글",
 * "마감 시점")에는 색 없는 타일이 선다 - 색 타일은 사람만 받는다.
 */
type Props = {
  state: HistoryState;
  reportId: string;
  round: Round;
  season: Season;
  people: Record<string, Person>;
  /**
   * 화면 오른쪽에 이미 칸이 있는가(평가 화면의 채점 칸). 있으면 넓은 화면에서 그
   * 칸에 들어가 서고, 없으면 화면 오른쪽 끝에 붙는다.
   */
  slot?: boolean;
  /** 보는 사람이 이 글의 팀인가. 비어 있을 때의 말이 달라진다. */
  mine?: boolean;
};

export default function HistoryPanel(props: Props) {
  // 닫혀 있을 때는 버전을 읽어 오지도 않는다.
  if (!props.state.open) return null;
  return <Open {...props} />;
}

/** 목록이 글 옆에 서 있는 폭인가. 창 크기를 바꾸면 따라간다. */
function useDocked() {
  const [docked, setDocked] = useState(isDocked);
  useEffect(() => {
    const query = window.matchMedia(H.DOCK.replace("@media ", ""));
    const update = () => setDocked(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return docked;
}

function Open({ state, reportId, round, season, people, slot = false, mine = false }: Props) {
  const { versions, diffs, loading, failed } = useVersions(reportId);
  const docked = useDocked();
  const sheetRef = useRef<HTMLElement>(null);
  const { open, wantLate, listShown, pick, close, closeList } = state;

  // 글 위에 떠 있는 상태인가(좁은 폭에서 목록이 펼쳐진 때).
  const floating = listShown && !docked;

  /*
     열리면 초점을 목록으로 옮긴다. 자판으로 연 사람이 바로 버전을 고를 수 있어야
     한다. 좁은 폭에서 접혀 있을 때는 옮기지 않는다 - 보이지 않는 곳으로 초점이 간다.
  */
  useEffect(() => {
    if (docked || listShown) sheetRef.current?.focus({ preventScroll: true });
    // 창 폭이 바뀐 것만으로 초점을 뺏지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, listShown]);

  // Esc 로 닫는다. 편집기나 다른 층이 이미 받아 쓴 Esc 는 건드리지 않는다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // 글 위에 떠 있는 동안에는 뒤의 글이 같이 밀리지 않게 한다. 옆에 서 있을 때는 잠그지 않는다.
  useEffect(() => {
    if (!floating) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [floating]);

  /*
     화면 끝에 붙어 서 있는 동안, 떠 있는 막대들이 그만큼 비켜설 수 있게 폭을
     알려 둔다(--dd-side). 글은 왼쪽으로 물러났는데 제출 막대만 화면 한가운데
     남으면 글과 어긋난다.
  */
  useEffect(() => {
    if (slot || !docked) return;
    const root = document.querySelector<HTMLElement>(".dd");
    root?.style.setProperty("--dd-side", `${H.PANEL_WIDTH}px`);
    return () => {
      root?.style.removeProperty("--dd-side");
    };
  }, [slot, docked]);

  // "무엇을 고쳤나" 로 열었으면 마감 뒤에 고친 것 가운데 가장 최근 것을 바로 보여준다.
  useEffect(() => {
    if (!wantLate || loading) return;
    const late = [...versions].reverse().find((v) => v.kind === "edit" && v.late);
    pick((late ?? versions[versions.length - 1])?.id ?? null);
  }, [wantLate, loading, versions, pick]);

  const lateEdits = versions.filter((v) => v.kind === "edit" && v.late).length;
  // 목록은 새것이 위. 날짜가 바뀌는 자리에 날짜를 한 번만 적는다.
  const rows = [...versions].reverse();
  const live = state.picked === null && !wantLate;

  return (
    <>
      <H.Scrim $shown={listShown} onClick={closeList} aria-hidden />
      <H.Sheet
        ref={sheetRef}
        tabIndex={-1}
        role={floating ? "dialog" : "complementary"}
        aria-modal={floating || undefined}
        aria-label="버전 기록"
        $slot={slot}
        $shown={listShown}
      >
        <H.SheetHead>
          <h2>버전 기록</h2>
          <H.CloseButton
            type="button"
            aria-label="버전 기록 닫기"
            // 옆에 서 있을 때는 기록을 닫고, 떠 있을 때는 목록만 접는다(보던 버전이 있으면 남는다).
            onClick={docked ? close : closeList}
          >
            <X size={18} weight="bold" />
          </H.CloseButton>
          <p>
            {loading ? (
              " "
            ) : lateEdits > 0 ? (
              <>
                마감 뒤에 <strong>{lateEdits}번</strong> 고쳤습니다
                {season.lateEditPenalty > 0
                  ? ` · 점수에서 ${season.lateEditPenalty}점이 빠집니다`
                  : ""}
              </>
            ) : (
              "마감 뒤에 고친 기록이 없습니다"
            )}
          </p>
        </H.SheetHead>

        <H.List>
          <H.Item type="button" $on={live} aria-pressed={live} onClick={() => pick(null)}>
            <H.Mark aria-hidden>
              <FileText size={17} weight="bold" />
            </H.Mark>
            <span>
              <b>지금 글</b>
              <small>
                <span>가장 최근 상태입니다</span>
              </small>
            </span>
          </H.Item>

          {loading && (
            <div style={{ padding: "22px 14px" }}>
              <Line $w="38%" $h={13} />
              <Line $w="86%" $h={18} style={{ marginTop: 18 }} />
              <Line $w="72%" $h={18} style={{ marginTop: 22 }} />
            </div>
          )}
          {failed && <H.Foot>버전 기록을 불러오지 못했습니다.</H.Foot>}
          {!loading && !failed && versions.length === 0 && (
            <H.Foot>
              {/* 쓰는 사람에게만 "쓰면 생긴다" 고 말한다. 읽으러 온 사람에게 쓰라고 하면 안 된다. */}
              {mine
                ? "아직 남은 버전이 없습니다. 글을 쓰기 시작하면 기록이 생깁니다."
                : "볼 수 있는 버전이 없습니다. 마감 전에 고친 기록은 그 팀에게만 보입니다."}
            </H.Foot>
          )}

          <H.Rows>
            {rows.map((v, i) => {
              const w = when(v.updatedAt);
              const newDay = i === 0 || when(rows[i - 1].updatedAt).day !== w.day;
              const d = diffs.get(v.id);
              const on = v.id === state.picked;
              const person = v.authorId ? people[v.authorId] : undefined;
              // 마감 시점은 누가 남긴 것이 아니라 마감 때의 글을 그대로 떠 둔 것이다.
              const milestone = v.kind === "deadline";
              const changed = d && (d.added > 0 || d.removed > 0) ? `+${d.added} −${d.removed}` : "";
              return (
                // 줄을 한 겹 감싼다. 올라오는 움직임과 누르는 반응을 다른 요소에 건다.
                <div key={v.id}>
                  {newDay && <H.Day>{w.day}</H.Day>}
                  <H.Item type="button" $on={on} aria-pressed={on} onClick={() => pick(v.id)}>
                    {milestone ? (
                      <H.Mark aria-hidden>
                        <FlagBanner size={17} weight="bold" />
                      </H.Mark>
                    ) : person ? (
                      <Face id={person.id} name={person.name} src={person.avatarUrl} size={34} />
                    ) : (
                      // 누가 남겼는지 알 수 없는 줄. 빈 타일로 자리만 맞춘다.
                      <H.Mark aria-hidden />
                    )}
                    <span>
                      <b>{milestone ? KIND.deadline : (person?.name ?? "알 수 없음")}</b>
                      <small>
                        {milestone ? (
                          <span>마감 때의 글입니다</span>
                        ) : (
                          <>
                            <span>{KIND[v.kind]}</span>
                            {v.late && <em>마감 뒤</em>}
                            {changed && <span>{changed}</span>}
                          </>
                        )}
                      </small>
                    </span>
                    <time dateTime={v.updatedAt}>{w.time}</time>
                  </H.Item>
                </div>
              );
            })}
          </H.Rows>

          {versions.length > 0 && (
            <H.Foot>
              {round.number}회차 마감은 {when(round.dueAt).day} {when(round.dueAt).time} 입니다. 마감
              전의 고친 기록은 그 팀에게만 보입니다.
            </H.Foot>
          )}
        </H.List>
      </H.Sheet>
    </>
  );
}
