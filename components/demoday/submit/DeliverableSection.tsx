import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { DownloadSimple } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { File as FileIcon } from "@phosphor-icons/react/dist/csr/File";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import React, { useId, useRef, useState } from "react";

import { useDemoday, useNow } from "lib/demoday/context";
import { daysUntil, koDateTime, remainText } from "lib/demoday/time";
import type { Deliverable, Person, Submission, Team } from "lib/demoday/types";
import * as S from "styles/demoday/submit";

import { checkFile, fmtSize, formatsOf, useDownload } from "./files";

/**
 * 제출물 한 가지를 내는 자리.
 *
 * 한 구역이 한 가지다. 위에서부터 무엇에 쓰는 것인지, 언제까지인지, 어떤 파일을
 * 받는지, 지금 제출본, 올리기, 이전 파일 순서로 놓인다.
 *
 * 다시 올려도 앞의 파일은 지워지지 않는다. 가장 나중에 올린 것이 제출본이고
 * 나머지는 기록으로 남는다. 그래서 올리기 전에 고른 파일을 한 번 보여준다 -
 * 잘못 고른 파일도 기록에 남기 때문이다.
 *
 * 팀 로고의 세 가지(심볼 · 워드마크 · 조합형)는 같은 것을 "칸" 으로 그린다(slot).
 * 하는 일은 같고 생김새만 작다 - 묶음의 머리가 마감과 받는 형식을 한 번 말하므로
 * 칸은 이름, 한 줄 설명, 지금 파일, 올리기만 가진다.
 */
type Props = {
  deliverable: Deliverable;
  team: Team;
  /** 이 팀이 이 제출물로 올린 것. 새것부터. */
  items: Submission[];
  people: Record<string, Person>;
  onAdded: (submission: Submission) => void;
  /** 묶음 안의 칸으로 그릴 때. 칸의 이름과 한 줄 설명을 준다. */
  slot?: { label: string; about: string };
  /** 개요에서 이 자리로 바로 올 때의 닻. */
  anchor?: string;
};

export default function DeliverableSection({
  deliverable,
  team,
  items,
  people,
  onAdded,
  slot,
  anchor,
}: Props) {
  const { store } = useDemoday();
  const now = useNow();
  const { download, busy: getting, failed } = useDownload();
  const inputRef = useRef<HTMLInputElement>(null);
  const oldId = useId();

  const [staged, setStaged] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);
  /* 끌고 들어온 깊이. 안쪽 요소를 지날 때마다 enter/leave 가 번갈아 온다. */
  const depth = useRef(0);
  const [dropping, setDropping] = useState(false);

  const [latest, ...older] = items;
  const due = deliverable.dueAt;
  const past = !!due && new Date(due).getTime() < now.getTime();
  const near = !!due && !past && daysUntil(due, now) <= 3;
  const formats = formatsOf(deliverable);

  /** 고른 파일을 살펴보고, 괜찮으면 올릴 준비를 한다. */
  const take = (files: File[]) => {
    setDone(false);
    if (files.length === 0) return;
    const file = files[0];
    const why = checkFile(file, deliverable);
    if (why) {
      setError(why);
      return;
    }
    setStaged(file);
    setNote("");
    // 여러 개를 놓았으면 첫 파일만 받았다고 알린다. 말없이 버리면 다 올라간 줄 안다.
    setError(
      files.length > 1
        ? `한 번에 한 파일만 올립니다. ${file.name} 하나만 골랐습니다.`
        : "",
    );
  };

  const send = async () => {
    if (!staged || sending) return;
    setSending(true);
    setError("");
    try {
      const added = await store.addSubmission({
        deliverableId: deliverable.id,
        teamId: team.id,
        file: staged,
        note: note.trim() || undefined,
      });
      onAdded(added);
      setStaged(null);
      setNote("");
      setDone(true);
    } catch (e) {
      // 고른 파일은 그대로 둔다. 다시 고르지 않고 바로 다시 올릴 수 있게.
      setError(e instanceof Error ? e.message : "파일을 올리지 못했습니다.");
    } finally {
      setSending(false);
    }
  };

  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

  const who = (s: Submission) => (s.uploadedBy ? people[s.uploadedBy]?.name : null);
  const meta = (s: Submission) =>
    [fmtSize(s.sizeBytes), who(s), koDateTime(s.createdAt)].filter(Boolean).join(" · ");

  const getButton = (s: Submission) => (
    <S.Get
      type="button"
      disabled={getting === s.id}
      aria-label={`${s.fileName} 받기`}
      onClick={() => void download(s)}
    >
      <DownloadSimple size={16} weight="bold" />
      {getting === s.id ? "여는 중…" : "받기"}
    </S.Get>
  );

  return (
    <S.Deliver
      id={anchor}
      $dropping={dropping}
      $slot={!!slot}
      aria-labelledby={`deliver-${deliverable.id}`}
      onDragEnter={(e) => {
        if (!hasFiles(e) || sending) return;
        depth.current += 1;
        setDropping(true);
      }}
      onDragOver={(e) => {
        if (!hasFiles(e) || sending) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDropping(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        depth.current = 0;
        setDropping(false);
        if (!sending) take(Array.from(e.dataTransfer.files));
      }}
    >
      {slot ? (
        <>
          <S.SlotHead>
            <h3 id={`deliver-${deliverable.id}`}>{slot.label}</h3>
            {latest && <span>제출</span>}
          </S.SlotHead>
          {slot.about && <S.About $slot>{slot.about}</S.About>}
        </>
      ) : (
        <>
          <S.DeliverHead>
            <h2 id={`deliver-${deliverable.id}`}>{deliverable.title}</h2>
            {/* 마감이 정해진 것만 적는다. 정해지지 않았다는 말은 화면 머리가 한 번 한다. */}
            {due && (
              <S.Due $near={near}>
                {past
                  ? `마감 지남 · ${koDateTime(due)}`
                  : `${koDateTime(due)}까지 · ${remainText(due, now)}`}
              </S.Due>
            )}
          </S.DeliverHead>
          {deliverable.description && <S.About>{deliverable.description}</S.About>}
          <S.Formats>
            {formats ? `${formats} 파일 · ` : ""}50MB 까지
          </S.Formats>
        </>
      )}

      {latest ? (
        <>
          {!slot && <S.Label>지금 제출본</S.Label>}
          {/* 새로 올리면 줄이 새로 서며 올라온다. 무엇이 제출본이 되었는지 눈이 따라간다. */}
          <S.FileRow key={latest.id} $slot={!!slot}>
            <FileIcon size={20} />
            <S.FileText>
              <b>{latest.fileName}</b>
              <small>{meta(latest)}</small>
              {latest.note && <p>{latest.note}</p>}
            </S.FileText>
            {getButton(latest)}
          </S.FileRow>
          {failed?.id === latest.id && <S.Bad role="alert">{failed.message}</S.Bad>}
        </>
      ) : (
        !slot && <S.None>아직 올리지 않았습니다.</S.None>
      )}

      {/* 브라우저의 파일 칸은 숨기고 우리 버튼이 대신 누른다. */}
      <input
        ref={inputRef}
        type="file"
        hidden
        tabIndex={-1}
        accept={deliverable.accept.map((e) => `.${e}`).join(",") || undefined}
        onChange={(e) => {
          take(Array.from(e.target.files ?? []));
          // 같은 파일을 다시 골라도 반응하게 비운다.
          e.target.value = "";
        }}
      />

      {staged ? (
        <S.Stage $busy={sending}>
          <S.StageFile>
            <FileIcon size={20} />
            <div style={{ minWidth: 0 }}>
              <b>{staged.name}</b>
              <small>{fmtSize(staged.size)}</small>
            </div>
          </S.StageFile>
          <S.Note
            type="text"
            value={note}
            maxLength={80}
            disabled={sending}
            aria-label={`${deliverable.title} 메모`}
            placeholder="한 줄 메모(선택). 예: 배경이 투명한 버전"
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              // 한글을 조합하는 중의 엔터는 글자를 확정하는 것이다. 그때는 올리지 않는다.
              if (e.key === "Enter" && !e.nativeEvent.isComposing) void send();
            }}
          />
          <S.StageFoot>
            <p aria-live="polite">
              {sending
                ? "올리는 중…"
                : latest
                  ? "올리면 이 파일이 제출본이 됩니다"
                  : ""}
            </p>
            <div>
              <S.Cancel
                type="button"
                disabled={sending}
                onClick={() => {
                  setStaged(null);
                  setNote("");
                  setError("");
                }}
              >
                취소
              </S.Cancel>
              <S.Send type="button" disabled={sending} onClick={() => void send()}>
                올리기
              </S.Send>
            </div>
          </S.StageFoot>
        </S.Stage>
      ) : (
        <S.Controls $slot={!!slot}>
          {/*
            아직 내지 않은 것만 잉크 단추다. 이미 낸 것의 "새 파일" 과 묶음 안의 칸은
            조용한 단추로 둔다 - 검은 단추가 다섯 개 서면 무엇부터 할지 알 수 없다.
          */}
          {slot || latest ? (
            <S.PickQuiet type="button" onClick={() => inputRef.current?.click()}>
              <UploadSimple size={17} weight="bold" />
              {latest ? "새 파일 올리기" : `${slot ? `${slot.label} ` : ""}올리기`}
            </S.PickQuiet>
          ) : (
            <S.Pick type="button" onClick={() => inputRef.current?.click()}>
              <UploadSimple size={18} weight="bold" />
              파일 올리기
            </S.Pick>
          )}
          <span>{dropping ? "여기에 놓으면 됩니다" : slot ? "" : "이 구역에 끌어다 놓아도 됩니다"}</span>
        </S.Controls>
      )}

      {error && <S.Bad role="alert">{error}</S.Bad>}
      {done && !staged && !error && (
        <S.Good role="status">올렸습니다. 이 파일이 지금 제출본입니다.</S.Good>
      )}

      {older.length > 0 && (
        <>
          <S.More
            type="button"
            $open={open}
            aria-expanded={open}
            aria-controls={oldId}
            onClick={() => setOpen((v) => !v)}
          >
            <CaretRight size={14} weight="bold" />
            이전 파일 {older.length}개
          </S.More>
          {open && (
            <S.Old id={oldId}>
              {older.map((s) => (
                <React.Fragment key={s.id}>
                  <S.FileRow $old>
                    <FileIcon size={18} />
                    <S.FileText $old>
                      <b>{s.fileName}</b>
                      <small>{meta(s)}</small>
                      {s.note && <p>{s.note}</p>}
                    </S.FileText>
                    {getButton(s)}
                  </S.FileRow>
                  {failed?.id === s.id && <S.Bad role="alert">{failed.message}</S.Bad>}
                </React.Fragment>
              ))}
            </S.Old>
          )}
        </>
      )}
    </S.Deliver>
  );
}
