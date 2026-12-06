import { useRouter } from "next/router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import useSWR, { SWRConfig, preload, useSWRConfig } from "swr";

import { useAuth } from "lib/supabase/useAuth";

import { preview, previewStore } from "./preview";
import type { DemodayStore } from "./store";
import type { Here, Overview } from "./types";

/**
 * 작업 공간 전체가 나눠 쓰는 것: 저장소, 시계, 지금 보는 사람.
 *
 * 화면마다 useAuth 를 따로 부르면 페이지를 옮길 때마다 세션과 프로필을 다시
 * 읽는다. 여기서 한 번 읽고 아래로 내려준다.
 */

type Mode = "live" | "preview";

type Ctx = {
  store: DemodayStore;
  mode: Mode;
  /** 지금. 미리보기에서는 견본의 시각이다. 직접 new Date() 를 쓰지 않는다. */
  now: () => Date;
  /** 로그인한 사람. 미리보기에는 없다. 지난번 자료를 사람별로 적어 두는 데 쓴다. */
  userId?: string;
};

const DemodayContext = createContext<Ctx | null>(null);

type Gate =
  | { state: "loading" }
  | { state: "signed-out" }
  | { state: "not-approved" }
  | { state: "ready"; ctx: Ctx };

/**
 * 들어올 수 있는지 가린다.
 *
 * 개발 서버에서 로그인하지 않았으면 미리보기로 연다. 주소에 ?preview 가 붙어
 * 있으면 로그인했더라도 미리보기다 - 실제 자료를 건드리지 않고 화면을 고칠 때 쓴다.
 */
function useGate(): Gate {
  const router = useRouter();
  const { session, loading, isApproved } = useAuth();
  const [live, setLive] = useState<DemodayStore | null>(null);

  const forcedPreview =
    preview.available && router.isReady && router.query.preview !== undefined;
  const usePreview = preview.available && (forcedPreview || (!loading && !session));

  useEffect(() => {
    if (usePreview || !session || live) return;
    let alive = true;
    /*
       로그인한 것이 확인되면 바로 저장소를 받고 개요도 미리 읽기 시작한다.
       승인 여부(프로필)를 다 읽을 때까지 기다렸다가 시작하면 그만큼(0.1~0.2초)
       화면이 늦게 채워진다. 승인되지 않은 사람이면 서버가 빈 것을 돌려주고,
       화면은 어차피 아래에서 막는다.
    */
    void import("./supabase").then((m) => {
      if (!alive) return;
      void preload("dd/overview", () => m.supabaseStore.overview()).catch(() => undefined);
      setLive(m.supabaseStore);
    });
    return () => {
      alive = false;
    };
  }, [usePreview, session, live]);

  return useMemo<Gate>(() => {
    if (!router.isReady) return { state: "loading" };
    if (usePreview) {
      return {
        state: "ready",
        ctx: { store: previewStore, mode: "preview", now: () => preview.now() },
      };
    }
    if (loading) return { state: "loading" };
    if (!session) return { state: "signed-out" };
    if (!isApproved) return { state: "not-approved" };
    if (!live) return { state: "loading" };
    return {
      state: "ready",
      ctx: { store: live, mode: "live", now: () => new Date(), userId: session.user.id },
    };
  }, [router.isReady, usePreview, loading, session, isApproved, live]);
}

/* ─── 지난번에 본 것 ───────────────────────────────────────────────────── */

/*
   개요(팀, 회차, 제출 현황)를 이 브라우저에 적어 두었다가, 다음에 열 때 서버의
   답을 기다리지 않고 먼저 그린다. 그린 뒤에 바로 새로 읽어 바뀐 곳만 고친다.
   허브와 목록 화면이 "열자마자 채워져 있는" 것은 이것 덕분이다.

   사람마다 따로 적는다(같은 컴퓨터를 둘이 쓰는 경우). 이레가 지난 것은 쓰지
   않는다. 로그아웃하면 지운다. 글의 본문과 평가는 적지 않는다 - 개요에는 누가
   냈는지만 있고 무엇을 썼는지는 없다.
*/
const CACHE_PREFIX = "dd-cache:overview:";
const CACHE_DAYS = 7;

function readCache(userId: string): Overview | undefined {
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + userId);
    if (!raw) return undefined;
    const { at, data } = JSON.parse(raw) as { at: number; data: Overview };
    if (Date.now() - at > CACHE_DAYS * 86_400_000) return undefined;
    // 다른 사람 것으로 그리면 안 된다. 안에 적힌 사람도 맞는지 본다.
    return data?.viewer?.id === userId ? data : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(userId: string, data: Overview) {
  try {
    window.localStorage.setItem(CACHE_PREFIX + userId, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // 저장 공간이 없거나 막혀 있으면 다음에 조금 늦게 뜰 뿐이다.
  }
}

/** 로그아웃한 브라우저에는 남기지 않는다. */
export function clearDemodayCache() {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(CACHE_PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {
    // 지우지 못해도 다음 로그인 때 사람이 다르면 쓰지 않는다.
  }
}

export function DemodayProvider({
  children,
  fallback,
}: {
  children: React.ReactNode;
  /** 들어오기 전(읽는 중 · 로그인 안 함 · 승인 전)에 보여줄 것. */
  fallback: (gate: Exclude<Gate, { state: "ready" }>) => React.ReactNode;
}) {
  const gate = useGate();
  const userId = gate.state === "ready" ? gate.ctx.userId : undefined;
  // 처음 한 번만 읽는다. 다시 그릴 때마다 읽으면 새로 받은 것을 옛것이 덮는다.
  const cached = useMemo(() => (userId ? readCache(userId) : undefined), [userId]);

  useEffect(() => {
    if (gate.state === "signed-out") clearDemodayCache();
  }, [gate.state]);

  if (gate.state !== "ready") return <>{fallback(gate)}</>;

  return (
    <DemodayContext.Provider value={gate.ctx}>
      {/*
        창을 다시 볼 때마다 새로 읽지 않는다. 쓰는 중에 화면이 깜빡이면 글이
        날아간 줄 안다. 바뀐 것은 저장 직후에 해당 키만 다시 읽는다.
      */}
      <SWRConfig
        value={{
          revalidateOnFocus: false,
          dedupingInterval: 4000,
          keepPreviousData: true,
          fallback: cached ? { "dd/overview": cached } : {},
          onSuccess: (data, key) => {
            if (userId && key === "dd/overview") writeCache(userId, data as Overview);
          },
        }}
      >
        <LiveSync store={gate.ctx.store} />
        {children}
      </SWRConfig>
    </DemodayContext.Provider>
  );
}

/**
 * 누가 무엇을 바꾸면 읽어 둔 것을 전부 다시 읽는다.
 *
 * 제출, 공개, 팀 이름 변경 같은 일은 새로고침 없이 모두의 화면에 반영되어야 한다.
 * 저장소가 "바뀌었다" 는 신호를 주면 여기서 받아 다시 읽게 한다. 무엇이 바뀌었는지
 * 가려 읽지 않는 이유: 이 규모(서른 명)에서는 전부 다시 읽는 편이 틀릴 일이 없다.
 */
function LiveSync({ store }: { store: DemodayStore }) {
  const { mutate } = useSWRConfig();
  useEffect(() => {
    let timer: number | null = null;
    const off = store.watch(() => {
      // 신호가 몰려 와도 한 번만 읽는다.
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        void mutate(() => true);
      }, 120);
    });
    return () => {
      off();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [store, mutate]);
  return null;
}

export function useDemoday() {
  const ctx = useContext(DemodayContext);
  if (!ctx) throw new Error("DemodayProvider 밖에서 불렀습니다");
  return ctx;
}

/** 허브 자료. 어느 화면에서 불러도 한 번만 읽는다. */
export function useOverview() {
  const { store } = useDemoday();
  return useSWR<Overview>("dd/overview", () => store.overview());
}

const NOBODY: Here[] = [];

/**
 * 지금 글을 쓰는 자리에 들어와 있는 사람들.
 *
 * 누가 들어오거나 나가면 이것을 쓰는 화면만 다시 그린다. 읽어 둔 자료를 다시 읽지는
 * 않는다 - 들어오고 나가는 일은 잦고, 자료는 그대로다.
 */
export function useHere() {
  const { store } = useDemoday();
  const subscribe = useCallback((fn: () => void) => store.watchHere(fn), [store]);
  return useSyncExternalStore(
    subscribe,
    () => store.here(),
    () => NOBODY,
  );
}

/**
 * 흐르는 시계.
 *
 * 남은 시간처럼 저절로 바뀌는 글자에 쓴다. 기본은 30초마다 - 분 단위 글자에는
 * 그 정도면 충분하고, 매초 그리면 글을 쓰는 화면까지 같이 다시 그린다.
 */
export function useNow(everyMs = 30000) {
  const { now } = useDemoday();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now();
}

/**
 * 작업 공간 안의 주소를 만든다.
 *
 * 미리보기로 보는 중(?preview)이면 그 표시를 달아 준다. 로그인한 채로 미리보기를
 * 보다가 링크를 누르면 실제 자료 화면으로 넘어가 버리는 일을 막는다.
 */
export function useLink() {
  const router = useRouter();
  const keep = router.query.preview !== undefined;
  return useCallback(
    (path: string) => (keep ? `${path}${path.includes("?") ? "&" : "?"}preview` : path),
    [keep],
  );
}

/** 미리보기 상태(역할 · 시점)를 화면이 따라가게 한다. */
export function usePreviewState() {
  return useSyncExternalStore(
    preview.subscribe,
    () => `${preview.scene}|${preview.persona}`,
    () => "writing|",
  );
}
