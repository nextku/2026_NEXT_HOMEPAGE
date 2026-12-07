import { FlagBanner } from "@phosphor-icons/react/dist/csr/FlagBanner";
import React, { useCallback, useState } from "react";

import Face from "components/demoday/people/Face";
import { SECTIONS, type Person } from "lib/demoday/types";
import * as H from "styles/demoday/history";
import { Line } from "styles/demoday/shell";

import Lightbox from "../Lightbox";

import type { HistoryState } from "./state";
import { KIND, useVersions, when } from "./useVersions";

/**
 * 고른 버전.
 *
 * 글의 자리에 대신 들어온다. 바로 앞 버전에서 바뀐 곳이 표시된다 - 생긴 글자는
 * 밑줄 친 면으로, 없어진 글자는 지운 줄로.
 *
 * 맨 위의 한 줄이 "지금 글이 아니라 이 버전을 보고 있다" 를 말하고(누구의 버전인지
 * 얼굴과 이름으로, 언제 것인지 날짜와 시각으로), 지금 글로 돌아가는 길을 준다. 버전은 읽기만 한다. 그 사이에도 쓰는 화면은 뒤에 그대로
 * 살아 있어서(부르는 쪽이 숨겨 둔다) 돌아가면 쓰던 자리에서 이어 쓴다.
 */
type Props = {
  state: HistoryState;
  reportId: string;
  people: Record<string, Person>;
};

export default function HistoryView({ state, reportId, people }: Props) {
  const { versions, diffs, loading, failed } = useVersions(reportId);
  /** 크게 보고 있는 사진. */
  const [zoom, setZoom] = useState<string | null>(null);
  const closeZoom = useCallback(() => setZoom(null), []);

  if (!state.viewing) return null;

  const current = versions.find((v) => v.id === state.picked);
  const index = current ? versions.indexOf(current) : -1;
  const back = () => state.pick(null);

  // 목록을 기다리는 중이거나, "마감 뒤에 고친 것" 을 찾는 중이다.
  if (loading || state.wantLate) {
    return (
      <div aria-busy="true">
        <Line $w="100%" $h={54} />
        <Line $w="46%" $h={20} style={{ marginTop: 34 }} />
        <Line $w="92%" $h={15} style={{ marginTop: 22 }} />
        <Line $w="70%" $h={15} style={{ marginTop: 13 }} />
      </div>
    );
  }

  if (!current) {
    return (
      <>
        <H.Bar>
          <p>
            <b>{failed ? "버전 기록을 불러오지 못했습니다" : "볼 수 없는 버전입니다"}</b>
          </p>
          <div>
            <H.BarQuiet type="button" onClick={state.openList}>
              다른 버전
            </H.BarQuiet>
            <H.BarBack type="button" onClick={back}>
              <span className="long">지금 글로 돌아가기</span>
              <span className="short">지금 글로</span>
            </H.BarBack>
          </div>
        </H.Bar>
        <H.Hint>
          {failed
            ? "잠시 뒤에 다시 열어 주세요."
            : "지워졌거나, 마감 전에 고친 기록이라 그 팀에게만 보이는 버전입니다."}
        </H.Hint>
      </>
    );
  }

  const w = when(current.updatedAt);
  const person = current.authorId ? people[current.authorId] : undefined;
  // 마감 시점은 누가 남긴 것이 아니라 마감 때의 글을 그대로 떠 둔 것이다(목록과 같은 규칙).
  const milestone = current.kind === "deadline";
  const author = milestone ? undefined : person?.name;
  const d = diffs.get(current.id);
  const changed = d && (d.added > 0 || d.removed > 0) ? `+${d.added} −${d.removed}` : "";
  /** 누구의 버전인지 말하는 타일. 사람이면 얼굴, 마감 시점이면 색 없는 깃발. */
  const tile = (size: number) =>
    milestone ? (
      <H.Mark $size={size} aria-hidden>
        <FlagBanner size={Math.round(size / 2)} weight="bold" />
      </H.Mark>
    ) : person ? (
      <Face id={person.id} name={person.name} src={person.avatarUrl} size={size} />
    ) : null;

  return (
    // key 로 버전마다 다시 세운다. 옮길 때마다 옅은 데서 나타나 "다른 버전으로 바뀌었다" 가 보인다.
    <H.Stage key={current.id} aria-label={`${w.day} ${w.time} 버전`}>
      <H.Bar>
        <H.BarWho>
          <span className="face">{tile(30)}</span>
          <p>
            {author && <b className="who">{author}</b>}
            <span className="what">
              {author ? " · " : ""}
              {KIND[current.kind]}
              {" · "}
            </span>
            <b className="when">
              {w.short} {w.time}
            </b>
            {current.late && <em>마감 뒤</em>}
          </p>
        </H.BarWho>
        <div>
          <H.BarQuiet type="button" onClick={state.openList}>
            다른 버전
          </H.BarQuiet>
          <H.BarBack type="button" onClick={back}>
            <span className="long">지금 글로 돌아가기</span>
            <span className="short">지금 글로</span>
          </H.BarBack>
        </div>
      </H.Bar>

      <H.Caption>
        {/* 좁은 화면의 윗줄은 날짜와 시각만 적는다. 누가 무엇을 한 버전인지는 여기서 마저 말한다. */}
        <span className="narrow">
          {tile(24)}
          {author ? `${author} · ` : ""}
          {KIND[current.kind]}
        </span>
        {index > 0 ? (
          <>
            바로 앞 버전에서 바뀐 곳을 표시했습니다.
            {/* 본문과 같은 모양으로 한 번 보여준다. 읽어 주는 말은 아래 문장에 이미 있다. */}
            <H.Legend>
              <ins>넣은 글</ins>
              <del>뺀 글</del>
              {changed && <span>{changed}</span>}
            </H.Legend>
          </>
        ) : (
          "가장 처음 남은 버전입니다."
        )}
      </H.Caption>

      {SECTIONS.map((sec) => {
        const lines = diffs.get(current.id)?.lines[sec.key] ?? [];
        return (
          <H.Section key={sec.key}>
            <h3>
              <span>{sec.no}</span>
              {sec.title}
            </h3>
            {lines.length === 0 ? (
              <H.Hint>적지 않았습니다</H.Hint>
            ) : (
              lines.map((line, i) =>
                line.src ? (
                  /*
                     사진은 글자("(사진)")가 아니라 그림으로 보여준다. 마감 뒤에
                     어떤 사진을 넣고 뺐는지는 봐야 안다. 누르면 크게 열린다.
                  */
                  <H.Shot key={i} $kind={index > 0 ? line.kind : "same"}>
                    <i aria-hidden>{line.marker}</i>
                    <button
                      type="button"
                      aria-label="사진 크게 보기"
                      onClick={() => setZoom(line.src as string)}
                    >
                      <img src={line.src} alt="" loading="lazy" />
                    </button>
                    {index > 0 && line.kind !== "same" && (
                      <small>{line.kind === "add" ? "넣은 사진" : "뺀 사진"}</small>
                    )}
                  </H.Shot>
                ) : (
                  <H.Row key={i} $kind={index > 0 ? line.kind : "same"}>
                    <i aria-hidden>{line.marker}</i>
                    <span>
                      {line.parts.map((p, j) =>
                        index > 0 && p.kind === "add" ? (
                          <ins key={j}>{p.text}</ins>
                        ) : index > 0 && p.kind === "del" ? (
                          <del key={j}>{p.text}</del>
                        ) : p.kind === "del" ? null : (
                          <React.Fragment key={j}>{p.text}</React.Fragment>
                        ),
                      )}
                    </span>
                  </H.Row>
                ),
              )
            )}
          </H.Section>
        );
      })}
      {zoom && <Lightbox src={zoom} onClose={closeZoom} />}
    </H.Stage>
  );
}
