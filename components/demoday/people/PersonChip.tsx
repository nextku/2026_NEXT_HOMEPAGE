import { X } from "@phosphor-icons/react/dist/csr/X";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useLink, useOverview } from "lib/demoday/context";
import { teamName } from "lib/demoday/labels";
import * as S from "styles/demoday/people";

import Face from "./Face";
import PersonCard from "./PersonCard";

/**
 * 사람의 이름. 올리거나 누르면 그 사람의 프로필 카드가 뜬다.
 *
 * 여는 방법이 넷이다.
 *   - 마우스를 올린다: 잠깐 뒤에 뜨고, 이름에서도 카드에서도 벗어나면 닫힌다.
 *   - 누른다: 고정된다. 바깥을 누르거나 Esc 로 닫는다.
 *   - 자판으로 초점이 온다: 뜨기만 한다. Enter 를 치면 고정되고 초점이 카드로 간다.
 *   - 좁은 화면에서 누른다: 아래에서 시트로 올라온다.
 *
 * 한 번에 하나만 뜬다. 평가자 이름이 줄지어 있는 자리에서 마우스가 지나가면
 * 카드가 줄줄이 겹친다.
 *
 * 카드는 이름 옆이 아니라 작업 공간의 뿌리(.dd)에 붙인다. 이름이 놓인 줄 가운데는
 * 움직임(transform)이 걸린 것이 있는데(결과 화면), 그 안에 두면 고정 위치가 그
 * 줄을 기준으로 잡혀 엉뚱한 곳에 뜨고 잘린다. 뿌리에 붙이면 색 토큰과 화면 모드도
 * 그대로 받는다.
 */

/** 지금 떠 있는 카드를 닫는 함수. 새 카드가 뜰 때 먼저 부른다. */
let closeCurrent: (() => void) | null = null;

const OPEN_DELAY = 320;
const CLOSE_DELAY = 180;
const GAP = 8;
const EDGE = 12;

type Props = {
  /** 프로필 번호. 아직 가입하지 않은 사람(null)은 이름만 글자로 보인다. */
  id: string | null | undefined;
  /** 사람을 못 찾았을 때 보여줄 이름. 팀 명단처럼 이름을 이미 아는 자리에서 준다. */
  name?: string;
  /**
   * 이름 앞에 얼굴을 붙일 때의 크기. 글 속의 이름에는 주지 않는다 - 줄이 흐트러진다.
   * 팀원을 세워 보여주는 자리(글머리)에서만 쓴다.
   */
  face?: number;
};

type Mode = "closed" | "hover" | "pinned";

export default function PersonChip({ id, name, face }: Props) {
  const link = useLink();
  const { data } = useOverview();
  const person = id ? data?.people[id] : undefined;

  const trigger = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLAnchorElement>(null);
  const timer = useRef<number | null>(null);
  const [mode, setMode] = useState<Mode>("closed");
  // 미뤄 둔 닫기가 돌 때의 상태를 본다. 그 사이에 눌러서 고정했으면 닫지 않아야 한다.
  const modeRef = useRef<Mode>("closed");
  modeRef.current = mode;
  const [sheet, setSheet] = useState(false);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const [host, setHost] = useState<Element | null>(null);
  /** 자판으로 고정했는가. 그때만 초점을 카드 안으로 옮긴다. */
  const byKey = useRef(false);

  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const close = useCallback((restore = false) => {
    clear();
    setMode("closed");
    setPlace(null);
    if (closeCurrent === closer.current) closeCurrent = null;
    if (restore) trigger.current?.focus();
  }, []);
  // 다른 카드가 뜰 때 부르는 함수. 같은 것을 가리키게 한 번만 만든다.
  const closer = useRef(() => close());

  const open = useCallback((next: Exclude<Mode, "closed">) => {
    clear();
    if (closeCurrent && closeCurrent !== closer.current) closeCurrent();
    closeCurrent = closer.current;
    setHost(trigger.current?.closest(".dd") ?? document.body);
    setSheet(window.matchMedia("(max-width: 839.98px)").matches);
    setMode(next);
  }, []);

  useEffect(
    () => () => {
      clear();
      if (closeCurrent === closer.current) closeCurrent = null;
    },
    [],
  );

  /* 자리 잡기. 이름 아래에 두고, 아래가 모자라면 위로, 옆은 화면 안으로 민다. */
  const settle = useCallback(() => {
    const t = trigger.current;
    const c = card.current;
    if (!t || !c) return;
    const r = t.getBoundingClientRect();
    // 이름이 화면 밖으로 나갔으면 카드도 닫는다. 떠 있는 카드만 남으면 무엇의 카드인지 모른다.
    if (r.bottom < 0 || r.top > window.innerHeight) {
      close();
      return;
    }
    const w = c.offsetWidth;
    const h = c.offsetHeight;
    const below = r.bottom + GAP;
    const top = below + h > window.innerHeight - EDGE && r.top - GAP - h >= EDGE ? r.top - GAP - h : below;
    const left = Math.min(Math.max(r.left, EDGE), Math.max(EDGE, window.innerWidth - w - EDGE));
    setPlace({ left: Math.round(left), top: Math.round(top) });
  }, [close]);

  useLayoutEffect(() => {
    if (mode === "closed" || sheet) return;
    settle();
    const on = () => settle();
    window.addEventListener("scroll", on, { capture: true, passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on, { capture: true });
      window.removeEventListener("resize", on);
    };
  }, [mode, sheet, settle]);

  /* 떠 있는 동안: 바깥을 누르면 닫고, Esc 로 닫는다. */
  useEffect(() => {
    if (mode === "closed") return;
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (trigger.current?.contains(target) || card.current?.contains(target)) return;
      close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // 다른 층(버전 기록 등)까지 함께 닫히지 않게 여기서 멈춘다.
      e.stopPropagation();
      close(card.current?.contains(document.activeElement) ?? false);
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [mode, close]);

  /* 자판으로 고정했으면 카드 안의 첫 링크로 초점을 옮긴다. 카드는 문서의 끝에 붙어 있어 탭으로는 닿지 않는다. */
  useEffect(() => {
    if (mode !== "pinned" || !byKey.current) return;
    if (!sheet && !place) return;
    byKey.current = false;
    more.current?.focus();
  }, [mode, sheet, place]);

  /* 시트가 떠 있는 동안 뒤의 화면이 따라 움직이지 않게 한다. */
  useEffect(() => {
    if (mode === "closed" || !sheet) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [mode, sheet]);

  // 가입하지 않았거나 명단에서 못 찾은 사람은 글자로만 둔다. 눌러도 보여줄 것이 없다.
  if (!id || !person) {
    const label = person?.name ?? name ?? "이름 없음";
    if (!face) return <>{label}</>;
    return (
      <S.Plain>
        {/* 번호가 없으면 이름으로 색을 정한다. 같은 이름은 어디서나 같은 색이다. */}
        <Face id={id ?? label} name={label} size={face} />
        <span>{label}</span>
      </S.Plain>
    );
  }

  const team = data?.teams.find((t) => t.members.some((m) => m.profileId === id));
  const cardTeam = team
    ? { name: teamName(team), isLead: !!team.members.find((m) => m.profileId === id)?.isLead }
    : null;
  const href = link(`/members/people/${encodeURIComponent(id)}`);
  const label = `${person.name} 프로필`;

  const leaveSoon = () => {
    clear();
    timer.current = window.setTimeout(() => {
      if (modeRef.current === "hover") close();
    }, CLOSE_DELAY);
  };

  return (
    <>
      <S.Trigger
        ref={trigger}
        type="button"
        $face={!!face}
        aria-haspopup="dialog"
        aria-expanded={mode !== "closed"}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse" || mode !== "closed") return;
          clear();
          timer.current = window.setTimeout(() => open("hover"), OPEN_DELAY);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          if (mode === "hover") leaveSoon();
          else if (mode === "closed") clear();
        }}
        onFocus={(e) => {
          // 마우스로 눌러서 온 초점에는 반응하지 않는다(누름이 따로 처리한다).
          if (mode === "closed" && e.currentTarget.matches(":focus-visible")) open("hover");
        }}
        onBlur={(e) => {
          if (mode !== "hover") return;
          if (card.current?.contains(e.relatedTarget as Node)) return;
          close();
        }}
        onClick={(e) => {
          // 줄 전체가 링크인 자리 안에 놓여도 그 링크가 따라 눌리지 않게 한다.
          e.preventDefault();
          e.stopPropagation();
          if (mode === "pinned") {
            close();
            return;
          }
          // detail 이 0 이면 자판(Enter, Space)으로 누른 것이다.
          byKey.current = e.detail === 0;
          open("pinned");
        }}
      >
        {face ? (
          <>
            <Face id={person.id} name={person.name} src={person.avatarUrl} size={face} />
            <span>{person.name}</span>
          </>
        ) : (
          person.name
        )}
      </S.Trigger>

      {mode !== "closed" &&
        host &&
        createPortal(
          sheet ? (
            <>
              <S.Scrim onClick={() => close()} />
              <S.Sheet ref={card} role="dialog" aria-modal="true" aria-label={label}>
                <PersonCard
                  person={person}
                  team={cardTeam}
                  href={href}
                  moreRef={more}
                  close={
                    <S.Close type="button" aria-label="닫기" onClick={() => close(true)}>
                      <X size={18} weight="bold" />
                    </S.Close>
                  }
                />
              </S.Sheet>
            </>
          ) : (
            <S.Card
              ref={card}
              role="dialog"
              aria-label={label}
              $ready={!!place}
              style={place ?? { left: 0, top: 0 }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") clear();
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && mode === "hover") leaveSoon();
              }}
              onBlur={(e) => {
                // 초점이 카드와 이름 밖으로 나가면 닫는다. 떠 있는 채로 남으면 자판으로 닫을 방법이 없다.
                const next = e.relatedTarget as Node | null;
                if (next && (card.current?.contains(next) || trigger.current?.contains(next))) return;
                if (next) close();
              }}
            >
              <PersonCard person={person} team={cardTeam} href={href} moreRef={more} />
            </S.Card>
          ),
          host,
        )}
    </>
  );
}

/**
 * 이름 여럿을 가운뎃점으로 잇는다. "서지후 · 류하린 · 채은솔".
 * 평가자처럼 프로필 번호만 아는 자리에서 쓴다.
 */
export function PersonNames({ ids, empty = "" }: { ids: string[]; empty?: string }) {
  const { data } = useOverview();
  const known = ids.filter((id) => data?.people[id]);
  if (known.length === 0) return <>{empty}</>;
  return (
    <>
      {known.map((id, i) => (
        <React.Fragment key={id}>
          {i > 0 && " · "}
          <PersonChip id={id} />
        </React.Fragment>
      ))}
    </>
  );
}
