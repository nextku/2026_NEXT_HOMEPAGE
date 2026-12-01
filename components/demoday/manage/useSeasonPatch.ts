import { useCallback, useEffect, useState } from "react";
import { useSWRConfig } from "swr";

import { useDemoday } from "lib/demoday/context";
import type { Season, SeasonSettings } from "lib/demoday/types";

type Key = keyof SeasonSettings;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * 시즌 설정 하나를 바꾼다.
 *
 * 누르는 즉시 화면에 반영하고(스위치가 한 박자 늦게 넘어가면 안 눌린 줄 안다),
 * 다시 읽어 온 값이 따라오면 그쪽을 기준으로 삼는다. 실패하면 원래 값으로
 * 돌아가고, 실패한 그 설정 옆에 이유를 적는다 - 화면 맨 위에 적으면 무엇이
 * 실패했는지 알 수 없다.
 *
 * 저장이 끝났다고 바로 임시 값을 놓지 않는다. 그 순간의 자료는 아직 옛 값일
 * 수 있어서(useHeld 의 설명 참고) 손잡이가 옛 자리로 갔다가 돌아온다.
 */
export function useSeasonPatch(season: Season) {
  const { store } = useDemoday();
  const { mutate } = useSWRConfig();
  const [pending, setPending] = useState<Partial<SeasonSettings>>({});
  const [busy, setBusy] = useState<Key[]>([]);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});

  const drop = useCallback((key: Key) => {
    setPending((p) => {
      if (!(key in p)) return p;
      const next = { ...p };
      delete next[key];
      return next;
    });
  }, []);

  // 읽어 온 값이 따라온 설정은 임시 값을 내려놓는다.
  useEffect(() => {
    for (const key of Object.keys(pending) as Key[]) {
      if (same(pending[key], season[key])) drop(key);
    }
  }, [pending, season, drop]);

  const save = useCallback(
    async <K extends Key>(key: K, value: SeasonSettings[K]) => {
      setPending((p) => ({ ...p, [key]: value }));
      setBusy((b) => [...b, key]);
      setErrors((e) => ({ ...e, [key]: undefined }));
      try {
        await store.updateSeason({ [key]: value } as Partial<SeasonSettings>);
        await mutate("dd/overview");
        // 끝내 같아지지 않으면(서버가 값을 다듬은 경우) 읽어 온 값을 믿는다.
        window.setTimeout(() => drop(key), 4000);
      } catch (e) {
        drop(key);
        setErrors((prev) => ({
          ...prev,
          [key]: e instanceof Error ? e.message : "저장하지 못했습니다.",
        }));
      } finally {
        setBusy((b) => b.filter((k) => k !== key));
      }
    },
    [store, mutate, drop],
  );

  const value = <K extends Key>(key: K): SeasonSettings[K] =>
    (key in pending ? pending[key] : season[key]) as SeasonSettings[K];

  return { value, save, errors, saving: (key: Key) => busy.includes(key) };
}
