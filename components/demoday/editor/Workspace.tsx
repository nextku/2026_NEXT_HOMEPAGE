import { X } from "@phosphor-icons/react/dist/csr/X";
import { getSchema } from "@tiptap/core";
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSWRConfig } from "swr";
import { prosemirrorJSONToYXmlFragment, yXmlFragmentToProsemirrorJSON } from "y-prosemirror";

import Stamp from "components/demoday/Stamp";
import { DocSession, colorOf, previewTransport } from "lib/demoday/collab";
import { supabaseTransport } from "lib/demoday/collab-supabase";
import { useDemoday, useNow } from "lib/demoday/context";
import { isFilled, summarize } from "lib/demoday/doc";
import { dotDate, isLate, koDateTime, remainText } from "lib/demoday/time";
import {
  SECTIONS,
  type Report,
  type ReportContent,
  type Round,
  type Viewer,
} from "lib/demoday/types";
import * as S from "styles/demoday/doc";
import { Line } from "styles/demoday/shell";

import { useTypingOnTouch } from "./active";
import { baseExtensions } from "./extensions";
import KeyboardBar from "./KeyboardBar";
import SectionEditor from "./SectionEditor";

/**
 * 트래커를 쓰는 자리.
 *
 * 이 파일은 브라우저에서만 돈다(페이지가 dynamic 으로 부른다). Yjs 는 서버와
 * 브라우저에 두 벌이 섞여 들어오면 "Yjs was already imported" 로 깨진다.
 */

type Props = {
  report: Report;
  round: Round;
  viewer: Viewer;
  swrKey: unknown[];
  /**
   * 다섯 항목 아래, 떠 있는 막대가 가리지 않는 자리에 놓을 것(댓글).
   * 이 화면이 맨 아래 빈자리를 스스로 잡으므로, 밖에서 뒤에 붙이면 그 빈자리
   * 아래로 밀려난다. 안에 끼워 넣을 자리를 준다.
   */
  footer?: React.ReactNode;
};

export default function Workspace({ report, round, viewer, swrKey, footer }: Props) {
  const { store, mode } = useDemoday();
  const { mutate } = useSWRConfig();
  const now = useNow();
  const [session, setSession] = useState<DocSession | null>(null);
  /*
     알림은 둘로 가른다. 글을 못 연 것은 화면 맨 위에 계속 둔다(그때는 볼 글이
     없다). 쓰는 도중의 실패(사진을 못 올림, 제출 실패)는 아래 막대 위에 띄운다.
     맨 위에만 두었더니 다섯째 항목을 쓰는 사람에게는 보이지 않았다.
  */
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 9000);
    return () => clearTimeout(timer);
  }, [error]);
  const [confirming, setConfirming] = useState(false);
  // 화면 자판으로 쓰는 동안에는 제출 막대 자리를 서식 막대가 쓴다.
  const typing = useTypingOnTouch();
  const [busy, setBusy] = useState(false);
  /*
     제출 여부는 받아 온 글에서 읽는다. 따로 쥐고 있으면 같은 팀 사람이 제출했을
     때 내 화면만 "작성 중" 으로 남는다.
  */
  const status = report.status;
  const submittedAt = report.submittedAt;
  // 보고 있는 동안 제출로 바뀌었을 때만 도장이 찍히는 움직임을 준다.
  const before = useRef(report.status);
  const [justStamped, setJustStamped] = useState(false);
  useEffect(() => {
    if (before.current === "draft" && report.status === "submitted") setJustStamped(true);
    before.current = report.status;
  }, [report.status]);

  useEffect(() => {
    const transport =
      mode === "preview" ? previewTransport(report.id) : supabaseTransport(report.id);
    const s = new DocSession(transport, {
      id: viewer.id,
      name: viewer.name,
      color: colorOf(viewer.id),
    });
    let alive = true;

    void s
      .start()
      .catch(() => {
        if (alive) setFailed(true);
        throw new Error("start failed");
      })
      .then(() => {
      if (!alive) return;
      /*
         미리보기의 견본 글을 문서에 한 번 옮긴다. 저장된 것이 하나도 없을
         때만이다 - 두 번 옮기면 글이 두 벌이 된다.
      */
      const empty = SECTIONS.every((sec) => s.doc.getXmlFragment(sec.key).length === 0);
      if (mode === "preview" && empty && Object.keys(report.content).length > 0) {
        const schema = getSchema(baseExtensions());
        s.doc.transact(() => {
          for (const sec of SECTIONS) {
            const json = report.content[sec.key];
            if (json) prosemirrorJSONToYXmlFragment(schema, json, s.doc.getXmlFragment(sec.key));
          }
        });
      }
      setSession(s);
      })
      .catch(() => {
        /* 위에서 알렸다 */
      });

    return () => {
      alive = false;
      s.destroy();
      setSession(null);
    };
    // 글이 바뀌지 않는 한 세션을 다시 만들지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.id, viewer.id, mode]);

  /*
     읽는 화면용 문서를 따로 저장한다.

     평가자와 다른 팀은 변경 기록을 조립하지 않고 이 문서를 읽는다. 글쇠마다
     저장할 필요는 없어서 손이 멈추고 1.2초 뒤에 한 번 보낸다.
  */
  /** 이 글에 무언가 저장된 적이 있는가. 한 번 쓴 뒤 전부 지운 것은 저장해야 한다. */
  const saved = useRef(report.charCount > 0 || report.status === "submitted");
  useEffect(() => {
    if (!session) return;
    let timer: number | null = null;
    const push = () => {
      timer = null;
      const content: ReportContent = {};
      for (const sec of SECTIONS) {
        content[sec.key] = yXmlFragmentToProsemirrorJSON(
          session.doc.getXmlFragment(sec.key),
        ) as ReportContent[typeof sec.key];
      }
      const stats = summarize(content);
      /*
         열기만 한 빈 글은 저장하지 않는다. 편집기가 빈 문단을 하나씩 깔면서
         "바뀐 것" 으로 잡히는데, 그것까지 저장하면 버전 기록에 아무것도 안 쓴
         버전이 생긴다.
      */
      if (stats.charCount === 0 && !saved.current && !hasMedia(content)) return;
      saved.current = true;
      void store
        .saveReport(report.id, { content, ...stats })
        .then(() => {
          void mutate(swrKey, (prev: Report | null | undefined) =>
            prev ? { ...prev, content, ...stats, started: stats.charCount > 0 } : prev,
            { revalidate: false },
          );
          void mutate("dd/overview");
        })
        .catch(() => {
          /* 글 자체는 변경 기록으로 저장된다. 다음에 고칠 때 다시 보낸다. */
        });
    };
    const onUpdate = (_u: Uint8Array, origin: unknown) => {
      // 남이 고친 것은 그 사람이 저장한다. 내가 고친 것만 내가 보낸다.
      if (origin === "remote") return;
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(push, 1200);
    };
    session.doc.on("update", onUpdate);
    return () => {
      session.doc.off("update", onUpdate);
      if (timer !== null) {
        window.clearTimeout(timer);
        push();
      }
    };
  }, [session, store, report.id, mutate, swrKey]);

  // 못 보낸 글이 남은 채로 창을 닫으려 하면 한 번 붙잡는다.
  useEffect(() => {
    if (!session) return;
    const guard = (e: BeforeUnloadEvent) => {
      if (session.dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [session]);

  const submitted = status === "submitted";
  const pastDue = now.getTime() > new Date(round.dueAt).getTime();
  const late = submitted && isLate({ submittedAt }, round);

  const submit = async () => {
    setBusy(true);
    try {
      const next = await store.submitReport(report.id);
      setConfirming(false);
      void mutate(swrKey, (prev: Report | null | undefined) => (prev ? { ...prev, ...next } : prev), {
        revalidate: false,
      });
      void mutate("dd/overview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "제출하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const unsubmit = async () => {
    setBusy(true);
    try {
      const next = await store.unsubmitReport(report.id);
      void mutate(swrKey, (prev: Report | null | undefined) => (prev ? { ...prev, ...next } : prev), {
        revalidate: false,
      });
      void mutate("dd/overview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "취소하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {submitted && submittedAt && (
        <StampAt>
          <Stamp
            label={late ? "지각" : "제출"}
            date={dotDate(submittedAt)}
            size={92}
            play={justStamped}
          />
        </StampAt>
      )}

      {failed && <S.Notice $bad>글을 열지 못했습니다. 잠시 뒤에 다시 열어 주세요.</S.Notice>}
      {pastDue && !submitted && (
        <S.Notice>
          마감이 지났습니다. 지금 내면 지각으로 기록되고 점수에서 빠집니다.
        </S.Notice>
      )}
      {pastDue && submitted && (
        <S.Notice>
          마감 뒤에 고치면 고친 내용이 버전 기록으로 남고 운영진과 학회원에게 보입니다.
        </S.Notice>
      )}

      {SECTIONS.map((sec) => (
        <S.Section key={sec.key} aria-labelledby={`sec-${sec.key}`}>
          <S.SectionHead id={`sec-${sec.key}`}>
            <span>{sec.no}</span>
            {sec.title}
          </S.SectionHead>
          <S.Sheet>
            {session ? (
              <SectionEditor
                session={session}
                field={sec.key}
                placeholder={sec.hint}
                editable
                upload={(file) => store.uploadFile(file)}
                ownsFile={(url) => store.ownsFile(url)}
                onError={setError}
              />
            ) : (
              <>
                <Line $w="92%" $h={15} />
                <Line $w="64%" $h={15} style={{ marginTop: 13 }} />
              </>
            )}
          </S.Sheet>
        </S.Section>
      ))}

      {footer}

      <S.DockSpace />

      <KeyboardBar />

      <S.DockWrap $typing={typing}>
        {error && (
          <S.DockNote role="alert">
            <span>{error}</span>
            <button type="button" aria-label="알림 닫기" onClick={() => setError("")}>
              <X size={15} weight="bold" />
            </button>
          </S.DockNote>
        )}
        {/* 자판이 올라와 있으면 내린다. 자판을 내리면 다시 나온다. */}
        {!typing && (
        <S.Dock role="region" aria-label="저장과 제출">
          {session && <Presence session={session} />}

          {confirming ? (
            <>
              <S.DockText>
                <b>{round.number}회차를 제출합니다</b>
                {pastDue ? "지각으로 기록됩니다" : "마감 전까지는 계속 고칠 수 있습니다"}
              </S.DockText>
              <span style={{ display: "flex", gap: 4 }}>
                <S.Quiet type="button" onClick={() => setConfirming(false)}>
                  취소
                </S.Quiet>
                <S.Primary type="button" disabled={busy} onClick={submit}>
                  제출
                </S.Primary>
              </span>
            </>
          ) : submitted ? (
            <>
              <S.DockText>
                <b>제출되었습니다</b>
                {submittedAt ? koDateTime(submittedAt) : ""}
              </S.DockText>
              {!pastDue && (
                <S.Quiet type="button" disabled={busy} onClick={unsubmit}>
                  제출 취소
                </S.Quiet>
              )}
            </>
          ) : (
            <>
              <S.DockText>
                {session ? <SaveText session={session} /> : <b>여는 중…</b>}
                {remainText(round.dueAt, now)}
              </S.DockText>
              <S.Primary type="button" disabled={!session} onClick={() => setConfirming(true)}>
                제출
              </S.Primary>
            </>
          )}
        </S.Dock>
        )}
      </S.DockWrap>
    </>
  );
}

/** 글자는 없어도 사진이나 파일이 들어 있는가. */
function hasMedia(content: ReportContent) {
  return SECTIONS.some((sec) => isFilled(content[sec.key]));
}

function useSession(session: DocSession) {
  return useSyncExternalStore(
    (fn) => session.subscribe(fn),
    () => session.snapshot,
    () => 0,
  );
}

/** 저장 상태를 글자로. 점이나 토스트로 알리지 않는다(DESIGN.md 10). */
function SaveText({ session }: { session: DocSession }) {
  useSession(session);
  const s = session.save;
  if (s.kind === "saving") return <b>저장 중…</b>;
  if (s.kind === "offline") return <b>오프라인입니다. 연결되면 저장합니다</b>;
  if (!s.at) return <b>모두 저장됨</b>;
  const hh = String(s.at.getHours()).padStart(2, "0");
  const mm = String(s.at.getMinutes()).padStart(2, "0");
  return (
    <b>
      저장되었습니다 · {hh}:{mm}
    </b>
  );
}

/** 지금 함께 쓰는 사람. 혼자면 아무것도 그리지 않는다. */
function Presence({ session }: { session: DocSession }) {
  useSession(session);
  const peers = session.peers;
  if (peers.length === 0) return null;
  return (
    <S.Faces aria-label={`함께 쓰는 사람 ${peers.map((p) => p.name).join(", ")}`}>
      {peers.slice(0, 4).map((p) => (
        <S.Face key={p.id} $color={p.color} title={p.name}>
          {p.name.slice(0, 1)}
        </S.Face>
      ))}
    </S.Faces>
  );
}

/** 제목 옆 도장 자리. 제목 줄을 밀어내지 않게 머리 위에 띄운다. */
function StampAt({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      style={{ position: "relative", height: 0, display: "flex", justifyContent: "flex-end" }}
    >
      <div style={{ position: "absolute", bottom: 40, right: 0 }}>{children}</div>
    </div>
  );
}
