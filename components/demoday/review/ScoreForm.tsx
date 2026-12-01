import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";

import GrowText from "components/demoday/ui/GrowText";
import Segmented from "components/demoday/ui/Segmented";
import { useDemoday } from "lib/demoday/context";
import { isScored } from "lib/demoday/review";
import {
  CRITERIA,
  SCORE_STEPS,
  type CriterionKey,
  type Evaluation,
  type Scores,
} from "lib/demoday/types";
import * as S from "styles/demoday/review";
import { Line } from "styles/demoday/shell";

/**
 * 채점 칸.
 *
 * 네 기준을 낱말 네 칸 가운데 하나로 고르고, 피드백을 적는다. 고르거나 적는 대로
 * 저장된다 - 글을 읽다가 창을 닫아도 쓴 것이 남아야 한다. "평가 완료" 를 눌러야
 * 집계에 들어가고, 그 전까지는 쓴 사람과 운영진만 본다.
 *
 * 이 칸은 글 하나에 한 번 세워진다(key 로 갈아 끼운다). 처음 값만 받아 오고,
 * 그 뒤로는 여기서 쥔 값이 기준이다. 다른 화면이 다시 읽어 와도 쓰던 것을 덮지 않는다.
 *
 * 끝내면 다음 글로 가는 길이 그 자리에 선다. 평가자는 다섯 장을 이어서 보는데,
 * 한 장을 끝낼 때마다 목록으로 돌아가 다음 것을 찾게 하면 네 번을 헛걸음한다.
 */
type Props = {
  reportId: string;
  initial: Evaluation | undefined;
  /** 저장된 것을 알려준다. 읽어 둔 목록을 고쳐 두라는 뜻이다. */
  onSaved: (evaluation: Evaluation) => void;
  /** 아직 끝내지 않은 다음 글. 없으면 맡은 것을 다 끝낸 것이다. */
  next: { href: string; label: string } | null;
  /** 평가 목록. 다 끝냈을 때 돌아가는 곳이다(공개가 거기에 있다). */
  listHref: string;
};

type Save = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: Date } | { kind: "error"; message: string };

const clock = (d: Date) =>
  new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);

export default function ScoreForm({ reportId, initial, onSaved, next, listHref }: Props) {
  const { store, now } = useDemoday();
  const [scores, setScores] = useState<Scores>(initial?.scores ?? {});
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [done, setDone] = useState(initial?.status === "done");
  const [save, setSave] = useState<Save>({ kind: "idle" });

  /*
     저장은 한 번에 하나씩 보낸다. 앞의 것이 가는 중에 또 고치면 끝난 뒤에 마지막
     값으로 한 번 더 보낸다. 두 요청이 엇갈려 도착하면 옛 값이 새 값을 덮는다.
  */
  const latest = useRef({ scores, comment, done });
  latest.current = { scores, comment, done };
  // 부모가 다시 그려질 때마다 새 함수가 내려온다. 그때마다 저장 함수가 바뀌면 안 된다.
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  const nowRef = useRef(now);
  nowRef.current = now;
  const sending = useRef(false);
  const dirty = useRef(false);
  const timer = useRef<number | null>(null);
  const alive = useRef(true);

  const flush = useCallback(async () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    if (sending.current) {
      dirty.current = true;
      return;
    }
    sending.current = true;
    dirty.current = false;
    if (alive.current) setSave({ kind: "saving" });
    try {
      const v = latest.current;
      const saved = await store.saveEvaluation(reportId, {
        scores: v.scores,
        comment: v.comment.trim(),
        // 기준을 다 고르지 않은 것은 끝난 평가가 될 수 없다.
        done: v.done && isScored(v.scores),
      });
      onSavedRef.current(saved);
      if (alive.current) setSave({ kind: "saved", at: nowRef.current() });
    } catch (e) {
      if (alive.current) {
        setSave({ kind: "error", message: e instanceof Error ? e.message : "저장하지 못했습니다" });
      }
    } finally {
      sending.current = false;
      if (dirty.current) void flush();
    }
  }, [store, reportId]);

  const later = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 900);
  }, [flush]);

  // 떠날 때 아직 안 보낸 것이 있으면 보낸다.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current !== null) void flush();
    };
  }, [flush]);

  const pick = (key: CriterionKey, value: number) => {
    setScores((s) => ({ ...s, [key]: value }));
    later();
  };

  /*
     방금 이 손으로 끝냈는가. 그때만 초점을 "다음 글" 로 옮긴다 - 이미 끝낸 글을
     다시 열었을 때는 옮기지 않는다(읽으러 온 사람의 초점을 뺏는다).
  */
  const nextRef = useRef<HTMLAnchorElement>(null);
  const justDone = useRef(false);

  const finish = (value: boolean) => {
    justDone.current = value;
    setDone(value);
    latest.current = { ...latest.current, done: value };
    void flush();
  };

  useEffect(() => {
    if (!done || !justDone.current) return;
    justDone.current = false;
    // Enter 한 번이면 다음 글로 간다.
    nextRef.current?.focus({ preventScroll: true });
  }, [done]);

  // 글쇠 안내에 적을 보조 글쇠. 맥이 아니면 Ctrl 이다(둘 다 듣는다).
  const [mod, setMod] = useState("⌘");
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(window.navigator.platform)) setMod("Ctrl");
  }, []);

  const missing = CRITERIA.filter((c) => typeof scores[c.key] !== "number");
  const ready = isScored(scores);

  return (
    <>
      {CRITERIA.map((c) => (
        <S.Criterion key={c.key}>
          <h3>{c.label}</h3>
          <p>{c.ask}</p>
          <Segmented
            label={c.label}
            value={scores[c.key] ?? null}
            options={SCORE_STEPS.map((s) => ({ value: s.value, label: s.label }))}
            onChange={(v) => pick(c.key, v)}
          />
        </S.Criterion>
      ))}

      <S.Criterion>
        <h3>피드백</h3>
        <p>공개되면 그 팀과 모든 학회원이 읽습니다. 이름과 함께 실립니다.</p>
        {/* 글상자는 글쇠 이벤트를 내보내지 않는다. 감싼 칸에서 올라오는 것을 받는다. */}
        <div
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && ready && !done) {
              e.preventDefault();
              finish(true);
            }
          }}
        >
          <GrowText
            label="피드백"
            value={comment}
            onChange={(v) => {
              setComment(v);
              later();
            }}
            placeholder="잘한 점 하나와, 다음 주에 바꾸면 좋을 점 하나를 적어 주세요."
            rows={4}
            maxLength={4000}
          />
        </div>
      </S.Criterion>

      <S.FootDock>
        <S.PanelFoot>
          <p aria-live="polite">
            <b>
              {save.kind === "saving"
                ? "저장 중…"
                : save.kind === "saved"
                  ? `저장되었습니다 · ${clock(save.at)}`
                  : save.kind === "error"
                    ? save.message
                    : done
                      ? "평가를 끝냈습니다"
                      : "쓰는 대로 저장됩니다"}
            </b>
            {/* 끝냄과 끝내지 않음이 바뀔 때만 그 자리에서 이어 준다. 쓰는 동안에는 움직이지 않는다. */}
            <span key={done ? "done" : ready ? "ready" : "open"}>
              {done
                ? "집계에 들어갔습니다. 공개 전까지 고칠 수 있습니다"
                : ready
                  ? comment.trim()
                    ? "완료를 누르면 집계에 들어갑니다"
                    : "피드백을 아직 적지 않았습니다"
                  : `남은 기준: ${missing.map((c) => c.label).join(" · ")}`}
            </span>
          </p>
          {!done && (
            <S.Go type="button" disabled={!ready} onClick={() => finish(true)}>
              평가 완료
            </S.Go>
          )}
        </S.PanelFoot>

        {done && (
          <S.Next>
            {next ? (
              <Link href={next.href} passHref legacyBehavior>
                <S.GoLink ref={nextRef}>
                  <span>다음 글 · {next.label}</span>
                  <ArrowRight size={17} weight="bold" />
                </S.GoLink>
              </Link>
            ) : (
              <Link href={listHref} passHref legacyBehavior>
                <S.GoLink ref={nextRef}>
                  <span>모두 끝냈습니다 · 목록으로</span>
                  <ArrowRight size={17} weight="bold" />
                </S.GoLink>
              </Link>
            )}
            <S.Undo type="button" onClick={() => finish(false)}>
              완료 취소
            </S.Undo>
          </S.Next>
        )}
        <S.Keys>
          <kbd>←</kbd>
          <kbd>→</kbd> 앞뒤 글 · 피드백 칸에서 <kbd>{mod}</kbd>
          <kbd>Enter</kbd> 평가 완료
        </S.Keys>
      </S.FootDock>
    </>
  );
}

/** 채점 칸의 자리 표시. 네 기준과 피드백 칸을 실제와 같은 높이로 둔다. */
export function ScoreSkeleton() {
  return (
    <div aria-busy="true">
      {[0, 1, 2, 3].map((i) => (
        <S.Criterion key={i}>
          <Line $w="72px" $h={16} />
          <Line $w="82%" $h={13} style={{ marginTop: 9 }} />
          <Line $w="100%" $h={46} style={{ marginTop: 12 }} />
        </S.Criterion>
      ))}
      <S.Criterion>
        <Line $w="56px" $h={16} />
        <Line $w="100%" $h={124} style={{ marginTop: 14 }} />
      </S.Criterion>
    </div>
  );
}
