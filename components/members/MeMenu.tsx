import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { SignOut } from "@phosphor-icons/react/dist/csr/SignOut";
import { UserCircle } from "@phosphor-icons/react/dist/csr/UserCircle";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";

import Segmented from "components/demoday/ui/Segmented";
import { createClient, isSupabaseConfigured } from "lib/supabase/client";
import { signOut } from "lib/supabase/useAuth";
import { useTheme, type ThemeChoice } from "lib/theme";
import * as S from "styles/members/shell";

/**
 * 내 계정 단추와, 누르면 나오는 메뉴.
 *
 * 게시판·운영 화면과 데모데이 화면이 같은 것을 쓴다. 단추에는 사진과 이름이
 * 나온다. 구글로 들어온 사람은 구글의 사진이, 메일로 가입한 사람은 성 한 글자가
 * 놓인다.
 *
 * 넓은 화면에서는 누른 자리 아래에 작게 뜨고, 좁은 화면에서는 아래에서 시트로
 * 올라온다(DESIGN.md 11). 같은 내용을 두 모양으로 그리는 것은 CSS 가 한다.
 */

/** 구글 계정의 사진 주소. 로그인 정보에 들어 있어 따로 물어보지 않아도 된다. */
export function useMyAvatar() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    void createClient()
      .auth.getSession()
      .then(({ data }) => {
        const meta = (data.session?.user.user_metadata ?? {}) as Record<string, unknown>;
        const found = meta.avatar_url ?? meta.picture;
        // https 만 받는다. 남이 넣을 수 있는 값은 아니지만 그림 주소는 늘 확인한다.
        if (alive && typeof found === "string" && /^https:\/\//.test(found)) setUrl(found);
      });
    return () => {
      alive = false;
    };
  }, []);
  return url;
}

/** 사진, 없으면 성 한 글자. 사진이 깨지면 글자로 돌아간다. */
export function Avatar({ name, url, size = 26 }: { name: string; url?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initial = Array.from(name.trim())[0] ?? "?";
  return (
    <S.Avatar style={{ width: size, height: size, fontSize: Math.round(size * 0.46) }} aria-hidden>
      {url && !broken ? (
        // 구글은 다른 사이트에서 온 요청에 사진을 주지 않을 때가 있다. 어디서 왔는지 보내지 않는다.
        <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        initial
      )}
    </S.Avatar>
  );
}

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "기기 설정" },
  { value: "light", label: "밝게" },
  { value: "dark", label: "어둡게" },
];

export default function MeMenu({
  name,
  label,
  avatarUrl,
  canEdit,
  canSignOut = true,
  wide = false,
}: {
  name: string;
  label: string;
  avatarUrl?: string | null;
  /** 내 정보를 고칠 수 있는가(승인된 학회원). */
  canEdit: boolean;
  /** 미리보기에서는 로그아웃을 두지 않는다. 실제 로그인이 풀린다. */
  canSignOut?: boolean;
  wide?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useTheme();
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // 화면을 옮기면 닫는다. 열린 채로 다음 화면에 남으면 안 된다.
  useEffect(() => setOpen(false), [router.asPath]);

  const Button = wide ? S.MeButton : S.MobileMe;

  return (
    <span ref={wrap} style={{ display: "inline-flex" }}>
      <Button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${name} 계정 메뉴`}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar name={name} url={avatarUrl} size={wide ? 26 : 28} />
        {wide && name}
        <CaretDown size={13} weight="bold" />
      </Button>
      {open && (
        <>
          <S.Scrim onClick={() => setOpen(false)} />
          <S.Menu role="menu">
            <header>
              <Avatar name={name} url={avatarUrl} size={44} />
              <span>
                <b>{name}</b>
                {/* 공용 계정처럼 이름과 직책이 같은 값이면 한 번만 적는다. */}
                {label && label !== name && <small>{label}</small>}
              </span>
            </header>
            {canEdit && (
              <Link href="/members?view=me" passHref legacyBehavior>
                <a role="menuitem">
                  <UserCircle size={19} />
                  내 정보
                </a>
              </Link>
            )}
            <S.MenuGroup>
              <span id="me-theme">화면</span>
              <Segmented label="화면 모드" value={theme} options={THEMES} onChange={setTheme} />
            </S.MenuGroup>
            {canSignOut && (
              <button type="button" role="menuitem" onClick={() => signOut()}>
                <SignOut size={19} />
                로그아웃
              </button>
            )}
          </S.Menu>
        </>
      )}
    </span>
  );
}
