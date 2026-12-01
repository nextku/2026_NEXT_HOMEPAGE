import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import Link from "next/link";
import React, { useEffect, useState } from "react";

import Face from "components/demoday/people/Face";
import { loadMember, type Member } from "components/demoday/people/load";
import { useMyAvatar } from "components/members/MeMenu";
import PasswordFields from "components/members/PasswordFields";
import Suggest from "components/members/Suggest";
import { DEPARTMENT } from "constants/people";
import { memberLabel } from "lib/memberLabel";
import {
  changePassword,
  signOut,
  updateProfile,
  type Profile,
} from "lib/supabase/useAuth";
import * as M from "styles/members/me";
import * as U from "styles/members/ui";

/**
 * 내 정보.
 *
 * 맨 위에 "내가 남에게 어떻게 보이는가" 를 먼저 둔다(이름, 기수와 직책, 학과, 팀).
 * 이 화면에 오는 사람의 절반은 무엇을 고치러 온 것이 아니라 내 정보가 맞게
 * 들어가 있는지 보러 온다. 고치는 칸은 그 아래 구역들이다.
 *
 * 이름과 학과는 본인이 고친다 — 처음 신청할 때 오타가 나기 마련이고, 그걸
 * 고치자고 운영진을 불러야 하면 아무도 안 고친다.
 *
 * 기수는 읽기만 한다. 운영진이 명단과 대조해 승인한 근거가 기수이므로,
 * 승인된 뒤에 그것만 바뀌면 승인의 의미가 없어진다. 화면에서 막을 뿐 아니라
 * 정책(0006)이 실제로 거절한다.
 *
 * 비밀번호는 프로필 칸과 섞지 않고 따로 구역을 둔다. 이름을 고치려던 사람이
 * 비밀번호 칸을 채워야 하는 줄 알면 안 된다.
 */

const DEPARTMENTS = Object.values(DEPARTMENT);

/** "오후 3:07". 방금 저장한 것인지 알 수 있어야 저장을 믿는다. */
function clock() {
  return new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
}

export default function MyProfile({
  profile,
  hasPassword,
  onSaved,
}: {
  profile: Profile;
  /** 메일과 비밀번호로 가입한 계정인가. 구글로만 들어온 계정에는 비밀번호가 없다. */
  hasPassword: boolean;
  onSaved: () => void;
}) {
  const avatar = useMyAvatar();

  const [name, setName] = useState(profile.name);
  const [department, setDepartment] = useState(profile.department ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  /*
     방금 저장한 값. 저장이 끝난 뒤 새 프로필이 돌아오기까지 잠깐은 화면의 값과
     프로필이 다르다. 그 사이에 "고친 것이 있다" 로 읽혀 저장 단추가 다시 켜지지
     않게, 저장한 값을 기준으로 삼는다.
  */
  const [saved, setSaved] = useState<{ name: string; department: string } | null>(null);
  const base = saved ?? { name: profile.name, department: profile.department ?? "" };
  const dirty = name.trim() !== base.name || department.trim() !== base.department;

  const [pwOpen, setPwOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [pwValid, setPwValid] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwBad, setPwBad] = useState(false);

  /*
     남들이 보는 내 카드에서 팀을 읽어 온다(프로필 화면과 같은 조회). 팀이 없는
     사람이 더 많고, 못 읽어도 이 화면은 그대로 쓸 수 있어야 하므로 실패는 넘긴다.
  */
  const [team, setTeam] = useState<Member["team"]>(null);
  useEffect(() => {
    let alive = true;
    loadMember(profile.id)
      .then((m) => {
        if (alive) setTeam(m?.team ?? null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [profile.id]);

  const saveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !dirty) return;
    setBusy(true);
    setMsg("");

    const err = await updateProfile(profile.id, { name, department });
    setBad(!!err);
    // 점이나 토스트 없이 글자로 알린다(DESIGN.md 10).
    setMsg(err ?? `저장되었습니다 · ${clock()}`);
    if (!err) {
      setSaved({ name: name.trim(), department: department.trim() });
      onSaved();
    }
    setBusy(false);
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwBusy) return;
    if (!pwValid) {
      setPwBad(true);
      setPwMsg("아래 조건을 모두 채운 뒤 다시 눌러주세요.");
      return;
    }
    setPwBusy(true);
    setPwMsg("");

    const err = await changePassword(profile.email, current, next);
    setPwBad(!!err);
    setPwMsg(err ?? `비밀번호를 바꿨습니다 · ${clock()}`);
    if (!err) {
      setCurrent("");
      setNext("");
      setAgain("");
      setPwOpen(false);
    }
    setPwBusy(false);
  };

  const label = memberLabel(profile);
  // 공용 계정처럼 이름과 직책이 같은 값이면 한 번만 적는다.
  const shownLabel = label && label !== base.name ? label : "";

  return (
    <U.Page>
      <M.Hero>
        <U.Over>내 정보</U.Over>
        <M.Who>
          <Face id={profile.id} name={base.name || "?"} src={avatar} size={72} />
          <div style={{ minWidth: 0 }}>
            <M.Name>{base.name || "이름 없음"}</M.Name>
            {shownLabel && <M.Label>{shownLabel}</M.Label>}
            {(base.department || team) && (
              <M.Sub>
                {base.department}
                {base.department && team ? " · " : ""}
                {team && (
                  <Link href={`/members/demoday/teams/${team.number}`}>
                    {team.name}
                    {team.isLead ? " 팀장" : ""}
                  </Link>
                )}
              </M.Sub>
            )}
          </div>
        </M.Who>
        {/* 다른 학회원이 내 이름을 눌렀을 때 보는 화면. 고친 것이 어떻게 보이는지 여기서 확인한다. */}
        <Link href={`/members/people/${profile.id}`} passHref legacyBehavior>
          <U.Plain as="a">
            내 프로필 보기
            <ArrowRight size={16} weight="bold" />
          </U.Plain>
        </Link>
      </M.Hero>

      <M.Section aria-labelledby="me-profile">
        <M.Side>
          <h2 id="me-profile">프로필</h2>
          <p>이름과 학과는 직접 고칠 수 있습니다.</p>
        </M.Side>
        <M.Body>
          <U.Form onSubmit={saveInfo}>
            <U.FieldRow>
              <U.Field>
                <span>이름</span>
                <U.Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (msg) setMsg("");
                  }}
                  maxLength={20}
                  required
                />
              </U.Field>
              <U.FieldBox>
                <span>학과</span>
                <Suggest
                  label="학과"
                  value={department}
                  onChange={(v) => {
                    setDepartment(v);
                    if (msg) setMsg("");
                  }}
                  options={DEPARTMENTS}
                  maxLength={30}
                  required
                />
              </U.FieldBox>
            </U.FieldRow>

            {/*
               고친 것이 없으면 저장은 꺼져 있다. 켜지는 것이 곧 "고친 것이 있다" 는
               표시이고, 저장한 뒤에는 그 옆에 저장했다는 말과 시각이 남는다.
            */}
            <M.SaveRow>
              <U.Ink type="submit" disabled={busy || !dirty}>
                {busy ? "저장 중" : "저장"}
              </U.Ink>
              {msg && (
                <U.Said key={msg} $bad={bad} role="status">
                  {msg}
                </U.Said>
              )}
            </M.SaveRow>
          </U.Form>
        </M.Body>
      </M.Section>

      <M.Section aria-labelledby="me-account">
        <M.Side>
          <h2 id="me-account">계정</h2>
          <p>운영진이 확인한 값입니다. 잘못 들어갔다면 운영진에게 알려 주세요.</p>
        </M.Side>
        <M.Body>
          <M.Facts>
            <div>
              <dt>메일</dt>
              <dd>{profile.email}</dd>
            </div>
            {profile.generation !== null && (
              <div>
                <dt>기수</dt>
                <dd>{profile.generation}기</dd>
              </div>
            )}
            {profile.title && (
              <div>
                <dt>직책</dt>
                <dd>
                  {profile.staff_generation && profile.staff_generation !== profile.generation
                    ? `${profile.staff_generation}기 ${profile.title}`
                    : profile.title}
                </dd>
              </div>
            )}
          </M.Facts>
        </M.Body>
      </M.Section>

      <M.Section aria-labelledby="me-password">
        <M.Side>
          <h2 id="me-password">비밀번호</h2>
        </M.Side>
        <M.Body>
          {!hasPassword ? (
            <M.Fine>Google 계정으로 로그인하는 계정입니다. 따로 정한 비밀번호가 없습니다.</M.Fine>
          ) : !pwOpen ? (
            <M.SaveRow>
              <U.Plain type="button" onClick={() => setPwOpen(true)}>
                비밀번호 바꾸기
              </U.Plain>
              {/* 방금 바꿨다는 말은 접힌 뒤에도 남는다. */}
              {pwMsg && !pwBad && (
                <U.Said key={pwMsg} role="status">
                  {pwMsg}
                </U.Said>
              )}
            </M.SaveRow>
          ) : (
            <M.Open>
              <U.Form onSubmit={savePassword}>
                <U.Field>
                  <span>현재 비밀번호</span>
                  <U.Input
                    type="password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    autoComplete="current-password"
                    autoFocus
                    required
                  />
                </U.Field>

                <PasswordFields
                  email={profile.email}
                  password={next}
                  onPassword={setNext}
                  again={again}
                  onAgain={setAgain}
                  onValidChange={setPwValid}
                />

                {pwMsg && pwBad && (
                  <U.Notice $bad role="alert">
                    {pwMsg}
                  </U.Notice>
                )}

                <M.SaveRow>
                  <U.Ink type="submit" disabled={pwBusy || !current || !pwValid}>
                    {pwBusy ? "바꾸는 중" : "비밀번호 바꾸기"}
                  </U.Ink>
                  <U.Plain
                    type="button"
                    onClick={() => {
                      setPwOpen(false);
                      setPwMsg("");
                    }}
                  >
                    취소
                  </U.Plain>
                </M.SaveRow>
              </U.Form>
            </M.Open>
          )}
        </M.Body>
      </M.Section>

      <M.Section>
        <M.Side />
        <M.Body>
          <U.Plain type="button" onClick={() => signOut()}>
            로그아웃
          </U.Plain>
        </M.Body>
      </M.Section>
    </U.Page>
  );
}
