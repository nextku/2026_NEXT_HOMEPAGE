import Head from "next/head";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

import AuthShell from "components/members/AuthShell";
import PasswordFields from "components/members/PasswordFields";
import { createClient } from "lib/supabase/client";
import { updatePassword, useAuth } from "lib/supabase/useAuth";
import * as A from "styles/members/auth";
import * as U from "styles/members/ui";

/**
 * 새 비밀번호 정하기.
 *
 * 메일의 링크는 ?token_hash=... 를 달고 들어온다. 그 값을 verifyOtp 에 넘기면
 * 서버가 검증해 세션을 만들어준다. 브라우저에 미리 저장된 것이 필요 없으므로
 * 컴퓨터에서 요청하고 휴대폰에서 열어도 그대로 열린다.
 *
 * 처음에는 이것을 PKCE 링크로 두었는데, 그 방식은 요청한 브라우저에만 있는
 * 검증값을 쓴다. 메일을 다른 기기에서 여는 흔한 경우에 반드시 실패했다.
 */

export default function ResetPassword() {
  const router = useRouter();
  const { session, loading } = useAuth();

  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [pwValid, setPwValid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  // 주소에 토큰이 실려 왔다면 그것부터 검증한다. 끝나기 전에는 판단하지 않는다.
  const [exchanging, setExchanging] = useState(true);

  useEffect(() => {
    const url = new URL(window.location.href);
    const tokenHash = url.searchParams.get("token_hash");

    if (!tokenHash) {
      setExchanging(false);
      return;
    }

    createClient()
      .auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
      .then(() => {
        // 검증이 끝난 뒤에 지운다. 먼저 지우면 읽을 것이 없어진다.
        window.history.replaceState(null, "", url.pathname);
        setExchanging(false);
      })
      // 연결이 끊겨 던져졌을 때도 화면을 풀어 준다. 세션이 없으면 아래에서 "링크가 만료됐다" 로 안내한다.
      .catch(() => setExchanging(false));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    // 규칙과 일치 여부는 아래 칸들이 실시간으로 판단한다. 여기서는 그 결과만 본다.
    if (!pwValid) {
      setError("아래 조건을 모두 채운 뒤 다시 눌러주세요.");
      return;
    }

    setBusy(true);
    setError("");
    const err = await updatePassword(password);
    if (err) setError(err);
    else setDone(true);
    setBusy(false);
  };

  /*
     네 가지 상태가 있고 저마다 제목과 할 일이 하나씩이다.
       reading - 주소의 토큰을 확인하는 중. 자리 표시만 둔다(예전에는 빈 화면이었다).
       closed  - 이 브라우저에서는 열 수 없는 링크. 코드로 바꾸는 길을 알려준다.
       form    - 새 비밀번호를 적는다.
       done    - 끝났다. 게시판으로 간다.
  */
  const state = loading || exchanging ? "reading" : !session ? "closed" : done ? "done" : "form";

  const intro =
    state === "reading" ? (
      <>
        <U.Line $w="72%" $h={44} />
        <U.Line $w="88%" $h={15} />
      </>
    ) : state === "closed" ? (
      <>
        <A.Title>이 링크로는 열 수 없습니다</A.Title>
        <A.Lead>
          재설정 링크는 요청한 그 브라우저에서만 열립니다. 컴퓨터에서 요청하고
          휴대폰 메일 앱에서 열면 이 화면이 나옵니다.
        </A.Lead>
      </>
    ) : state === "done" ? (
      <>
        <A.Title>비밀번호를 바꿨습니다</A.Title>
        <A.Lead>새 비밀번호로 계속 이용하시면 됩니다.</A.Lead>
      </>
    ) : (
      <>
        <A.Title>새 비밀번호</A.Title>
        <A.Lead>앞으로 이 비밀번호로 로그인합니다.</A.Lead>
      </>
    );

  return (
    <>
      <Head>
        <title>비밀번호 재설정 | 고려대학교 소프트웨어 창업학회 NEXT</title>
        <meta name="robots" content="noindex" />
      </Head>
      <AuthShell introKey={state} intro={intro}>
        {state === "reading" && (
          <div aria-busy="true" style={{ display: "grid", gap: 14 }}>
            <U.Line $w="100%" $h={48} />
            <U.Line $w="100%" $h={48} />
            <U.Line $w="100%" $h={46} style={{ borderRadius: 999 }} />
          </div>
        )}

        {state === "closed" && (
          <>
            <U.Notice>
              메일에 함께 적힌 <b>여섯 자리 코드</b>를 쓰면 어느 기기에서든 바꿀 수
              있습니다.
            </U.Notice>
            <A.Actions>
              <U.Go type="button" onClick={() => router.replace("/login")}>
                코드로 비밀번호 바꾸기
              </U.Go>
            </A.Actions>
          </>
        )}

        {state === "done" && (
          <A.Actions>
            <U.Go type="button" onClick={() => router.replace("/members")}>
              게시판으로
            </U.Go>
          </A.Actions>
        )}

        {state === "form" && (
          <A.Form onSubmit={submit}>
            <PasswordFields
              email={session?.user?.email ?? undefined}
              password={password}
              onPassword={setPassword}
              again={again}
              onAgain={setAgain}
              onValidChange={setPwValid}
            />

            {error && (
              <U.Notice $bad role="alert">
                {error}
              </U.Notice>
            )}

            <U.Go type="submit" $block disabled={busy || !pwValid}>
              {busy ? "저장 중" : "비밀번호 바꾸기"}
            </U.Go>
          </A.Form>
        )}
      </AuthShell>
    </>
  );
}
