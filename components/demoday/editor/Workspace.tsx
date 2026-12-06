import { X } from "@phosphor-icons/react/dist/csr/X";
import { getSchema } from "@tiptap/core";
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSWRConfig } from "swr";
import { prosemirrorJSONToYXmlFragment, yXmlFragmentToProsemirrorJSON } from "y-prosemirror";

import PersonFace from "components/demoday/people/Face";
import Stamp from "components/demoday/Stamp";
import { DocSession, colorOf, previewTransport, type Peer } from "lib/demoday/collab";
import { supabaseTransport } from "lib/demoday/collab-supabase";
import { useDemoday, useNow, useOverview } from "lib/demoday/context";
import { isFilled, summarize } from "lib/demoday/doc";
import { dotDate, isAutoSubmit, isLate, koDateTime, remainText } from "lib/demoday/time";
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

  /*
     이 글에 들어와 있다고 알린다. 여섯 팀 목록이 팀 옆에 얼굴로 보여준다.
     화면을 떠나면 내린다.
  */
  useEffect(
    () => store.enter({ teamId: report.teamId, roundId: report.roundId }),
    [store, report.teamId, report.roundId],
  );

  /*
     따라가기. 얼굴을 누르면 그 사람의 커서가 있는 곳으로 화면이 가고, 그 사람이
     옮겨 갈 때마다 따라간다. 같은 얼굴을 다시 누르면 멈춘다.
  */
  const [following, setFollowing] = useState<string | null>(null);
  const follow = useCallback((id: string) => setFollowing((now) => (now === id ? null : id)), []);
  const unfollow = useCallback(() => setFollowing(null), []);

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
  // 누르지 않았는데 마감 때 쓴 글이 그대로 제출된 것.
  const auto = submitted && isAutoSubmit({ submittedAt }, round);
  const { data: overview } = useOverview();
  const editPenalty = overview?.season.lateEditPenalty ?? 0;

  /*
     마감이 지났는데 쓰던 글이 작성 중으로 남아 있으면 서버가 살펴보게 한다. 마감 때
     쓴 글이 있었다면 제출로 바뀐다(자동 제출). 글을 열어 둔 채 마감을 넘긴 팀이 가장
     먼저 여기에 걸린다. 살펴보는 동안에는 "지금 내면 지각" 이라고 말하지 않는다 -
     대개는 지각이 아니다. 살펴본 뒤에도 작성 중이면 마감 때 비어 있던 글이다.
  */
  const stuck = pastDue && !submitted && report.charCount > 0;
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!stuck || settled) return;
    let alive = true;
    void store
      .settleDeadline(report.id)
      .then(() => mutate(swrKey))
      .catch(() => undefined)
      .then(() => {
        if (alive) setSettled(true);
      });
    return () => {
      alive = false;
    };
    // swrKey 는 부를 때마다 새 배열이라 넣지 않는다. 글이 같으면 같은 열쇠다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stuck, settled, store, report.id, mutate]);
  const lateDraft = pastDue && !submitted && (!stuck || settled);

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
      {lateDraft && (
        <S.Notice>
          마감이 지났습니다. 지금 내면 지각으로 기록되고 점수에서 빠집니다.
        </S.Notice>
      )}
      {pastDue && submitted && (
        <S.Notice>
          마감이 지났습니다. 지금부터 고치면 고친 내용이 버전 기록에 남아 운영진과 학회원에게 보이고,
          의미 있는 수정이면 {editPenalty > 0 ? `${editPenalty}점이 ` : ""}감점됩니다.
        </S.Notice>
      )}

      {SECTIONS.map((sec) => (
        <S.Section key={sec.key} aria-labelledby={`sec-${sec.key}`}>
          <S.SectionTop>
            <S.SectionHead id={`sec-${sec.key}`}>
              <span>{sec.no}</span>
              {sec.title}
            </S.SectionHead>
            {session && (
              <SectionPeers session={session} field={sec.key} following={following} onFollow={follow} />
            )}
          </S.SectionTop>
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
        {session && <Arrivals session={session} />}
        {session && following && <Follow session={session} id={following} onStop={unfollow} />}
        {/* 자판이 올라와 있으면 내린다. 자판을 내리면 다시 나온다. */}
        {!typing && (
        <S.Dock
          role="region"
          aria-label="저장과 제출"
          // 마감 뒤의 낸 글에는 오른쪽에 단추가 없다(제출 취소는 마감 전까지만).
          $bare={!confirming && submitted && pastDue}
        >
          {session && <Presence session={session} following={following} onFollow={follow} />}

          {confirming ? (
            <>
              <S.DockText>
                <b>{round.number}회차를 제출합니다</b>
                {pastDue ? "지각으로 기록되고 감점됩니다" : "마감 전까지는 계속 고칠 수 있습니다"}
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
                <b>{auto ? "자동 제출되었습니다" : "제출되었습니다"}</b>
                {/* 마감 뒤에는 낸 시각 대신, 지금 고치면 어떻게 되는지를 적는다. 낸 시각은 글 머리에 있다. */}
                {pastDue ? "마감 뒤에 고치면 감점됩니다" : submittedAt ? koDateTime(submittedAt) : ""}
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
                {/* 마감 때 비어 있던 글이다. 남은 시간 대신, 지금 내면 어떻게 되는지를 적는다. */}
                {lateDraft ? "지금 내면 지각으로 감점됩니다" : remainText(round.dueAt, now)}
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

/** 커서가 놓인 항목을 "02 이번 주의 레슨런" 처럼. 글 밖이면 null. */
function placeOf(peer: Peer) {
  const sec = SECTIONS.find((x) => x.key === peer.section);
  return sec ? `${sec.no} ${sec.title}` : null;
}

/**
 * 함께 쓰는 사람의 얼굴. 누르면 그 사람을 따라간다.
 *
 * 사진이 있으면 사진, 없으면 첫 글자다. 첫 글자 타일의 색은 글 속 커서의 색과 같다.
 */
function PeerFace({
  peer,
  size,
  following,
  onFollow,
}: {
  peer: Peer;
  size: number;
  following: string | null;
  onFollow: (id: string) => void;
}) {
  const { data } = useOverview();
  const on = following === peer.id;
  const place = placeOf(peer);
  return (
    <S.FaceButton
      type="button"
      $size={size}
      aria-pressed={on}
      aria-label={on ? `${peer.name} 님 따라가기 그만` : `${peer.name} 님 따라가기`}
      title={place ? `${peer.name} · ${place}` : peer.name}
      onClick={() => onFollow(peer.id)}
    >
      <PersonFace id={peer.id} name={peer.name} src={data?.people[peer.id]?.avatarUrl} size={size} />
    </S.FaceButton>
  );
}

/** 지금 함께 쓰는 사람. 혼자면 아무것도 그리지 않는다. */
function Presence({
  session,
  following,
  onFollow,
}: {
  session: DocSession;
  following: string | null;
  onFollow: (id: string) => void;
}) {
  useSession(session);
  const peers = session.peers;
  if (peers.length === 0) return null;
  return (
    <S.Faces role="group" aria-label={`함께 쓰는 사람 ${peers.map((p) => p.name).join(", ")}`}>
      {peers.slice(0, 4).map((p) => (
        <PeerFace key={p.id} peer={p} size={30} following={following} onFollow={onFollow} />
      ))}
      {peers.length > 4 && <S.FaceMore>+{peers.length - 4}</S.FaceMore>}
    </S.Faces>
  );
}

/** 이 항목에 커서를 둔 사람. 항목 제목 줄의 오른쪽 끝에 선다. */
function SectionPeers({
  session,
  field,
  following,
  onFollow,
}: {
  session: DocSession;
  field: string;
  following: string | null;
  onFollow: (id: string) => void;
}) {
  useSession(session);
  const here = session.peers.filter((p) => p.section === field);
  if (here.length === 0) return null;
  return (
    <S.SectionFaces role="group" aria-label={`이 항목을 쓰는 사람 ${here.map((p) => p.name).join(", ")}`}>
      {here.map((p) => (
        <PeerFace key={p.id} peer={p} size={24} following={following} onFollow={onFollow} />
      ))}
    </S.SectionFaces>
  );
}

/** 글 속에서 그 사람의 커서 표시를 찾는다(SectionEditor 가 data-peer 를 붙인다). */
function caretOf(id: string) {
  const all = document.querySelectorAll<HTMLElement>(".dd-caret");
  for (let i = 0; i < all.length; i += 1) {
    if (all[i].dataset.peer === id) return all[i];
  }
  return null;
}

/**
 * 그 사람의 커서가 화면의 편한 띠(위의 머리와 아래 막대에 가리지 않는 가운데)를
 * 벗어났으면 가운데로 데려온다. 띠 안에 있으면 화면을 건드리지 않는다 - 한 줄
 * 옮길 때마다 화면이 흔들리면 읽을 수가 없다.
 */
function bringIntoView(id: string) {
  const caret = caretOf(id);
  if (!caret) return;
  const box = caret.getBoundingClientRect();
  const h = window.innerHeight;
  if (box.top >= h * 0.16 && box.bottom <= h * 0.66) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  caret.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
}

const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

/**
 * 따라가는 동안.
 *
 * 막대 위에 누구를 따라가는지 한 줄로 말하고, 그 사람이 옮겨 갈 때마다 화면을
 * 옮긴다. 내가 스스로 화면을 움직이거나 글을 쓰기 시작하면 멈춘다 - 그때부터는
 * 내 자리가 먼저다. Esc 와 같은 얼굴을 다시 누르는 것도 멈춤이다.
 */
function Follow({ session, id, onStop }: { session: DocSession; id: string; onStop: () => void }) {
  useSession(session);
  const peer = session.peers.find((p) => p.id === id);
  const gone = !peer;

  // 그 사람이 나가면 따라가기도 끝난다.
  useEffect(() => {
    if (gone) onStop();
  }, [gone, onStop]);

  /*
     화면을 옮길 때를 접속 소식에 맞추지 않고, 글이 놓인 자리가 바뀌는 것을 직접 본다.

     커서 표시는 편집기가 제 때에 따로 그린다. 접속 소식을 받고 한참 뒤일 수도 있고
     (그 사람이 방금 친 글자가 아직 내게 닿지 않았으면 커서가 설 자리가 없다), 소식
     없이 글만 닿아 자리가 밀릴 수도 있다. 소식을 받은 직후 한 번만 보았더니 옛 자리를
     보고 "화면 안에 있다" 며 지나쳤다.
  */
  useEffect(() => {
    if (gone) return;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => bringIntoView(id));
    };
    check();
    const watcher = new MutationObserver(check);
    watcher.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [id, gone]);

  useEffect(() => {
    const within = (e: Event, selector: string) =>
      e.target instanceof Element && e.target.closest(selector) !== null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onStop();
      else if (within(e, ".ProseMirror, input, textarea")) onStop();
      // 단추 위의 띄어쓰기는 누름이다. 화면을 옮기는 글쇠로 세지 않는다.
      else if (SCROLL_KEYS.has(e.key) && !within(e, "button, a")) onStop();
    };
    const onPointer = (e: PointerEvent) => {
      // 글을 누르면 내 커서가 생긴다. 화면 오른쪽의 스크롤 막대를 잡는 것도 스스로 옮기는 것이다.
      if (within(e, ".ProseMirror") || e.target === document.documentElement) onStop();
    };
    window.addEventListener("wheel", onStop, { passive: true });
    window.addEventListener("touchmove", onStop, { passive: true });
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("wheel", onStop);
      window.removeEventListener("touchmove", onStop);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [onStop]);

  if (!peer) return null;
  const place = placeOf(peer);
  return (
    <>
      {/* 따라가는 사람의 이름표는 흐려지지 않게 붙들어 둔다. 어느 커서인지 놓치지 않게. */}
      <style>{`.dd-caret[data-peer="${CSS.escape(id)}"] .dd-caret-name{animation:none}`}</style>
      <S.DockNote role="status">
        <span>
          <b>{peer.name}</b> 님을 따라가는 중 · {place ?? "커서가 글 밖에 있습니다"}
        </span>
        <button type="button" aria-label="따라가기 그만" onClick={onStop}>
          <X size={15} weight="bold" />
        </button>
      </S.DockNote>
    </>
  );
}

/** 같은 사람이 잠깐 끊겼다 다시 붙는 것은 새로 들어온 것으로 치지 않는다. */
const QUIET_MS = 10 * 60 * 1000;

/**
 * 누가 함께 있는지 한 줄로 알린다.
 *
 * 글을 열었을 때 이미 쓰고 있는 사람이 있으면 한 번, 그 뒤로는 누가 새로 들어올
 * 때마다 한 번 말하고 몇 초 뒤에 사라진다. 나가는 것은 말하지 않는다 - 막대에서
 * 얼굴이 빠지는 것으로 충분하다.
 */
function Arrivals({ session }: { session: DocSession }) {
  const version = useSession(session);
  /** 사람마다 마지막으로 본 때. null 이면 아직 처음 둘러보기 전이다. */
  const seen = useRef<Map<string, number> | null>(null);
  const [note, setNote] = useState("");

  // 열자마자는 먼저 와 있던 사람의 소식이 아직 오는 중이다. 잠깐 기다렸다가 한 번에 말한다.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const at = Date.now();
      const peers = session.peers;
      seen.current = new Map(peers.map((p) => [p.id, at] as [string, number]));
      if (peers.length > 0) setNote(`${peers.map((p) => p.name).join(", ")} 님이 함께 쓰고 있습니다`);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [session]);

  useEffect(() => {
    const known = seen.current;
    if (!known) return;
    const at = Date.now();
    const fresh: string[] = [];
    for (const p of session.peers) {
      const last = known.get(p.id);
      if (last === undefined || at - last > QUIET_MS) fresh.push(p.name);
      known.set(p.id, at);
    }
    if (fresh.length > 0) setNote(`${fresh.join(", ")} 님이 들어왔습니다`);
  }, [session, version]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(""), 5000);
    return () => window.clearTimeout(timer);
  }, [note]);

  if (!note) return null;
  return (
    <S.DockNote role="status" $plain>
      <span>{note}</span>
    </S.DockNote>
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
