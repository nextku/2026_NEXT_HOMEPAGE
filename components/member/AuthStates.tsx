import React, { useEffect, useRef, useState } from "react";

import GenerationPick from "components/members/GenerationPick";
import Steps from "components/members/Steps";
import Suggest from "components/members/Suggest";
import { DEPARTMENT } from "constants/people";
import { pokeMemberMail } from "lib/pokeMemberMail";
import { createClient } from "lib/supabase/client";
import { signOut, type Profile } from "lib/supabase/useAuth";
import { squircle } from "styles/demoday/base";
import * as U from "styles/members/ui";
import styled from "styled-components";

/**
 * 승인 전 화면들.
 *
 * 신청서, 대기, 거절. 게시판 본체와 성격이 달라 한 파일에 두면 그 파일이
 * "가입 절차 + 게시판" 두 가지를 동시에 설명하게 된다.
 *
 * 세 화면 모두 한 가지만 말한다: 지금 어느 걸음인지, 다음에 무슨 일이 일어나는지,
 * 지금 할 일이 있는지. 맨 위의 걸음 줄(Steps)은 로그인 화면의 가입과 같은 것이다.
 */

const DEPARTMENTS = Object.values(DEPARTMENT);

/** "오후 3:07". 방금 확인한 것인지 아까 확인한 것인지 알 수 있어야 한다. */
function clock() {
  return new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
}

/* ─── 신청서 ──────────────────────────────────────────────────────────── */

export function Application({
  profile,
  onDone,
  onCancel,
}: {
  profile: Profile;
  onDone: () => void;
  /** 대기 중에 고치러 들어온 경우에만 있다. 그만두고 대기 화면으로 돌아간다. */
  onCancel?: () => void;
}) {
  /*
     이름 칸은 미리 채우지 않는다. 구글로 가입하면 계정의 이름("Eugene Lee" 같은)이
     프로필에 먼저 들어와 있는데, 그것이 칸에 채워져 있으면 그대로 두고 낸다. 그러면
     명단의 이름과 달라서 승인해도 팀에 이어지지 않는다(2026-12-02 에 실제로 그랬다).
     한글 이름이라도 명단과 다르게 적혀 있을 수 있어서, 언어를 가리지 않고 비운다.
     한 번 낸 신청을 고치러 온 경우(학과가 이미 있다)에만 본인이 적었던 이름을 보여준다.
  */
  const [name, setName] = useState(profile.department ? profile.name : "");
  const [generation, setGeneration] = useState(
    profile.generation ? String(profile.generation) : "",
  );
  const [department, setDepartment] = useState(profile.department ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 한 번 냈던 것을 고치는 중인가. 제목과 단추의 말이 달라진다.
  const again = !!onCancel || profile.status === "rejected";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    // 기수는 직접 그린 칸이라 브라우저가 "필수" 를 대신 말해주지 않는다.
    if (!generation) {
      setError("기수를 골라 주세요.");
      return;
    }
    setBusy(true);
    setError("");

    // 직접 update 하지 않고 함수를 부른다. 거절 → 재신청일 때 status 를
    // pending 으로 되돌리는 일은 본인 권한으로 할 수 없기 때문이다.
    const { error: err } = await createClient().rpc("submit_profile", {
      p_name: name.trim(),
      p_generation: Number(generation),
      p_department: department.trim(),
    });

    if (err) {
      setError("신청을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    // 운영진에게 승인 요청 메일이 가게 한다. 실패해도 신청은 끝났다.
    void pokeMemberMail();
    onDone();
  };

  return (
    <U.Narrow>
      <Head>
        <Steps at={1} />
        <U.Title>{again ? "신청 내용 고치기" : "학회원 확인"}</U.Title>
        <U.Lead>이름과 기수, 학과를 적어 주시면 운영진이 확인한 뒤 승인합니다.</U.Lead>
      </Head>

      <U.Form onSubmit={submit}>
        <U.Field>
          <span>이름</span>
          <U.Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="김넥스트"
            autoComplete="name"
            maxLength={20}
            required
          />
          <small>학회에 등록된 이름 그대로 적어 주세요. 이름이 같아야 팀에 연결됩니다.</small>
        </U.Field>

        <U.FieldBox>
          <span id="apply-generation">기수</span>
          <GenerationPick
            labelledBy="apply-generation"
            value={generation}
            onChange={(v) => {
              setGeneration(v);
              if (error) setError("");
            }}
          />
        </U.FieldBox>

        <U.FieldBox>
          <span>학과</span>
          <Suggest
            label="학과"
            value={department}
            onChange={setDepartment}
            options={DEPARTMENTS}
            placeholder="컴퓨터학과"
            maxLength={30}
            required
          />
        </U.FieldBox>

        {error && (
          <U.Notice $bad role="alert">
            {error}
          </U.Notice>
        )}

        <Submit>
          <U.Go type="submit" disabled={busy} $block>
            {busy ? "제출 중" : again ? "다시 제출" : "승인 신청"}
          </U.Go>
          {/* 어느 계정으로 내는지는 내는 단추 바로 아래에 둔다. 다른 계정이었다면 여기서 바꾼다. */}
          <Account>
            <span>{profile.email} 계정으로 신청합니다.</span>
            {onCancel ? (
              <U.Quiet type="button" onClick={onCancel}>
                그만두기
              </U.Quiet>
            ) : (
              <U.Quiet type="button" onClick={() => signOut()}>
                다른 계정으로 로그인
              </U.Quiet>
            )}
          </Account>
        </Submit>
      </U.Form>
    </U.Narrow>
  );
}

/* 걸음 줄, 제목, 설명. header 라서 화면이 열릴 때 차례로 올라온다(작업 공간 공통). */
const Head = styled.header`
  display: grid;
  gap: 12px;
  margin-bottom: 30px;

  > p {
    margin-top: 0;
  }
`;

const Submit = styled.div`
  display: grid;
  gap: 10px;
  margin-top: 6px;
`;

const Account = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 2px 12px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink-3);

  > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;

/* ─── 대기 ────────────────────────────────────────────────────────────── */

export function Waiting({
  profile,
  onCheck,
  onRewrite,
}: {
  profile: Profile;
  /** 승인됐는지 다시 읽는다. 승인됐다면 이 화면이 게시판으로 바뀐다. */
  onCheck: () => void;
  onRewrite: () => void;
}) {
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState("");
  const last = useRef(0);

  const check = () => {
    last.current = Date.now();
    setChecking(true);
    onCheck();
  };

  /*
     다시 읽은 프로필이 돌아오면(같은 값이라도 새로 받은 것이다) 확인이 끝난 것이다.
     승인됐다면 이 화면은 이미 사라졌으므로, 여기까지 왔다는 것은 아직이라는 뜻이다.
  */
  useEffect(() => {
    if (!checking) return;
    setChecking(false);
    setCheckedAt(clock());
    // checking 은 넣지 않는다. 누른 순간이 아니라 프로필이 새로 온 순간에만 돌아야 한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  /*
     다른 일을 하다 이 탭으로 돌아오면 묻지 않아도 한 번 확인한다. 기다리는 사람이
     할 일은 "다시 들어와 보는 것" 뿐이어야 한다. 너무 잦지 않게 30초에 한 번까지만.
  */
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - last.current < 30_000) return;
      last.current = Date.now();
      setChecking(true);
      onCheck();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [onCheck]);

  return (
    <U.Narrow>
      <Head>
        <Steps at={2} />
      </Head>

      <U.InkField>
        <div>
          <h2>운영진 승인을 기다리고 있습니다</h2>
          <p>
            운영진이 아래 내용을 확인한 뒤 승인합니다. 사람이 직접 확인하는 일이라 바로
            끝나지 않을 수 있습니다. 승인되면 가입한 메일로 알려 드리고, 이 화면이 게시판으로
            바뀝니다.
          </p>
        </div>
        <U.InkFacts>
          <div>
            <dt>이름</dt>
            <dd>
              {profile.generation}기 {profile.name}
            </dd>
          </div>
          {profile.department && (
            <div>
              <dt>학과</dt>
              <dd>{profile.department}</dd>
            </div>
          )}
          <div>
            <dt>계정</dt>
            <dd>{profile.email}</dd>
          </div>
        </U.InkFacts>
      </U.InkField>

      <Below>
        <U.Actions>
          <U.Plain type="button" onClick={check} disabled={checking}>
            {checking ? "확인 중" : "승인됐는지 확인"}
          </U.Plain>
          <U.Plain type="button" onClick={onRewrite}>
            신청 내용 고치기
          </U.Plain>
        </U.Actions>
        {/* 눌렀는데 화면이 그대로면 고장으로 읽힌다. 확인했고 아직이라는 것을 그 자리에서 말한다. */}
        {checkedAt && !checking && (
          <U.Said key={checkedAt} role="status">
            아직 승인 전입니다 · {checkedAt} 확인
          </U.Said>
        )}
        <U.Quiet type="button" onClick={() => signOut()}>
          로그아웃
        </U.Quiet>
      </Below>
    </U.Narrow>
  );
}

const Below = styled.div`
  display: grid;
  justify-items: start;
  gap: 10px;
  margin-top: 16px;
`;

/* ─── 거절 ────────────────────────────────────────────────────────────── */

export function Rejected({
  profile,
  onRewrite,
}: {
  profile: Profile;
  onRewrite: () => void;
}) {
  return (
    <U.Narrow>
      <Head>
        <Steps at={1} />
        <U.Title>승인되지 않았습니다</U.Title>
        <U.Lead>
          {profile.reject_note
            ? "운영진이 아래와 같이 남겼습니다. 내용을 고쳐 다시 내면 다시 확인합니다."
            : "명단에서 확인되지 않았습니다. 기수와 이름을 고쳐 다시 내면 다시 확인합니다."}
        </U.Lead>
      </Head>

      {profile.reject_note && <Reason>{profile.reject_note}</Reason>}

      {/* 무엇을 냈는지 다시 보여준다. 틀린 곳은 대개 여기서 바로 보인다. */}
      <Sent>
        <div>
          <dt>낸 내용</dt>
          <dd>
            {profile.generation ? `${profile.generation}기 ` : ""}
            {profile.name}
            {profile.department ? ` · ${profile.department}` : ""}
          </dd>
        </div>
        <div>
          <dt>계정</dt>
          <dd>{profile.email}</dd>
        </div>
      </Sent>

      <U.Actions style={{ marginTop: 26 }}>
        <U.Go type="button" onClick={onRewrite}>
          고쳐서 다시 내기
        </U.Go>
        <U.Quiet type="button" onClick={() => signOut()}>
          로그아웃
        </U.Quiet>
      </U.Actions>
    </U.Narrow>
  );
}

/* 운영진이 남긴 말. 이 화면에서 가장 먼저 읽어야 하는 글이라 본문보다 크게 둔다. */
const Reason = styled.blockquote`
  margin: 0 0 22px;
  padding: 18px 20px;
  background: var(--sunken);
  font-size: 16.5px;
  font-weight: 600;
  line-height: 1.6;
  word-break: keep-all;
  overflow-wrap: anywhere;
  ${squircle(18)}
`;

const Sent = styled.dl`
  border-top: 1px solid var(--line-strong);

  > div {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr);
    align-items: baseline;
    gap: 10px;
    padding: 13px 0;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
  }
  dt {
    font-size: 13.5px;
    color: var(--ink-3);
  }
  dd {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
`;
