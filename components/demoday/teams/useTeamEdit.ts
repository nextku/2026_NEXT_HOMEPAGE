import { useCallback, useState } from "react";
import { useSWRConfig } from "swr";

import { useDemoday } from "lib/demoday/context";
import type { Overview, Team } from "lib/demoday/types";

import { draftOf, type FocusField, type TeamDraft, type TeamPatch } from "./TeamForm";

/**
 * 팀 정보를 고치는 흐름.
 *
 * 개요의 "내 팀" 자리와 팀 소개 화면이 같은 것을 쓴다. 두 곳에서 따로 지으면
 * 한쪽만 되돌리기를 빠뜨린다.
 *
 * 저장은 먼저 화면에 반영하고 칸을 닫는다. 서버가 거절하면 읽어 둔 것을 되돌리고,
 * 쓰던 값 그대로 칸을 다시 연다. 기다리는 동안 칸을 붙들어 두면 이름 하나
 * 바꾸는 일이 느리게 느껴진다.
 */
export function useTeamEdit(team: Team) {
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<TeamDraft | null>(null);
  const [focus, setFocus] = useState<FocusField | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  /** 어느 칸부터 채울지 알고 열 수 있다(비어 있는 것을 눌러 들어온 경우). */
  const open = useCallback(
    (at?: FocusField) => {
      setDraft((d) => d ?? draftOf(team));
      setFocus(at);
      setError("");
      setSaved(false);
      setEditing(true);
    },
    [team],
  );

  const cancel = useCallback(() => {
    setEditing(false);
    setDraft(null);
    setError("");
  }, []);

  const save = useCallback(
    async (patch: TeamPatch) => {
      let before: Overview | undefined;
      setError("");
      setSaving(true);
      setEditing(false);
      await mutate(
        "dd/overview",
        (cur: Overview | undefined) => {
          before = cur;
          return cur
            ? { ...cur, teams: cur.teams.map((t) => (t.id === team.id ? { ...t, ...patch } : t)) }
            : cur;
        },
        { revalidate: false },
      );
      try {
        await store.updateTeam(team.id, patch);
        setDraft(null);
        setSaved(true);
        void mutate("dd/overview");
      } catch (e) {
        await mutate("dd/overview", before, { revalidate: false });
        setError(e instanceof Error ? e.message : "팀 정보를 저장하지 못했습니다.");
        setEditing(true);
      } finally {
        setSaving(false);
      }
    },
    [mutate, store, team.id],
  );

  return { editing, draft, setDraft, focus, saving, saved, error, open, cancel, save };
}

/**
 * 아직 정하지 않은 것. 팀원에게 "무엇이 비었는지" 를 그 자리에서 알려준다.
 * 순서는 남이 이 팀을 알아보는 데 필요한 순서다.
 */
export function missingOf(team: Pick<Team, "name" | "serviceName" | "tagline" | "logoUrl">) {
  const list: { field: FocusField; label: string; cta: string }[] = [];
  if (!team.name?.trim()) list.push({ field: "name", label: "팀 이름", cta: "팀 이름 정하기" });
  if (!team.serviceName?.trim()) {
    list.push({ field: "serviceName", label: "서비스 이름", cta: "서비스 이름 정하기" });
  }
  if (!team.tagline?.trim()) {
    list.push({ field: "tagline", label: "솔루션 한 줄 소개", cta: "솔루션 한 줄 소개 적기" });
  }
  if (!team.logoUrl) list.push({ field: "logo", label: "로고", cta: "로고 올리기" });
  return list;
}

/** "팀 이름, 로고". 비어 있는 것을 한 문장에 넣을 때 쓴다. */
export const missingLine = (list: { label: string }[]) => list.map((m) => m.label).join(", ");
