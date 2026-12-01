import { ImageSquare } from "@phosphor-icons/react/dist/csr/ImageSquare";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import { X } from "@phosphor-icons/react/dist/csr/X";
import React, { useEffect, useRef, useState } from "react";

import { useDemoday } from "lib/demoday/context";
import type { Team } from "lib/demoday/types";
import * as R from "styles/demoday/review";
import * as S from "styles/demoday/teams";

import { hostOf, lengthOf, normalizeUrl, safeImage } from "./url";

/**
 * 팀 정보를 고치는 칸.
 *
 * 팀 이름, 서비스 이름, 솔루션 한 줄 소개, 로고, 링크. 팀원과 운영진만 연다(부르는
 * 쪽이 가린다. 서버도 정책으로 막는다).
 *
 * 운영진은 자기 팀이 아니어도 고칠 수 있다(DB 가 일부러 허락한다 - 팀이 못 고치는
 * 사정이 생기면 대신 고쳐 줘야 한다). 그때는 제목과 아랫줄이 그 사실을 말한다.
 * 모르고 남의 팀을 고치는 일이 없게.
 *
 * 쓰던 값은 부르는 쪽이 쥔다. 저장은 먼저 화면에 반영하고 이 칸을 닫는데,
 * 실패하면 쓰던 값 그대로 다시 열어야 하기 때문이다.
 */

export const LIMIT = { name: 20, serviceName: 30, tagline: 60, linkLabel: 20, links: 5 };
const LOGO_MAX = 5 * 1024 * 1024;

export type TeamDraft = {
  name: string;
  serviceName: string;
  tagline: string;
  logoUrl: string | null;
  links: { label: string; url: string }[];
};

export type TeamPatch = Pick<Team, "name" | "serviceName" | "tagline" | "logoUrl" | "links">;

/** 열자마자 초점을 둘 칸. 비어 있는 것을 눌러 들어왔을 때 그 칸에서 시작한다. */
export type FocusField = "name" | "serviceName" | "tagline" | "logo";

/** "팀 2로" · "팀 3으로". 숫자를 읽은 소리의 받침에 따라 조사가 갈린다(삼, 육, 영). */
const numberName = (n: number) => `팀 ${n}${[0, 3, 6].includes(n % 10) ? "으로" : "로"}`;

export const draftOf = (team: Team): TeamDraft => ({
  name: team.name ?? "",
  serviceName: team.serviceName ?? "",
  tagline: team.tagline ?? "",
  logoUrl: team.logoUrl,
  links: team.links.map((l) => ({ label: l.label, url: l.url })),
});

type Errors = {
  name?: string;
  serviceName?: string;
  tagline?: string;
  /** 링크는 줄마다 따로 알린다. */
  links: Record<number, string>;
};

/**
 * 쓴 값을 저장할 모양으로 바꾼다. 받을 수 없는 것이 있으면 어디가 왜 안 되는지 돌려준다.
 *
 * 글자 수는 입력 칸의 maxLength 로도 막지만 여기서 다시 센다. 붙여넣기나 자동
 * 입력은 그 제한을 지나칠 수 있다.
 */
export function checkDraft(draft: TeamDraft): { patch: TeamPatch | null; errors: Errors } {
  const errors: Errors = { links: {} };
  // 조사까지 붙여서 넘긴다. "소개은" 이 되지 않게.
  const over = (value: string, max: number, what: string) =>
    lengthOf(value.trim()) > max ? `${what} ${max}자까지 넣을 수 있습니다.` : undefined;

  errors.name = over(draft.name, LIMIT.name, "팀 이름은");
  errors.serviceName = over(draft.serviceName, LIMIT.serviceName, "서비스 이름은");
  errors.tagline = over(draft.tagline, LIMIT.tagline, "솔루션 한 줄 소개는");

  const links: Team["links"] = [];
  draft.links.forEach((row, i) => {
    const label = row.label.trim();
    const raw = row.url.trim();
    // 둘 다 비운 줄은 없는 줄로 본다.
    if (!label && !raw) return;
    if (!raw) {
      errors.links[i] = "주소를 넣어 주세요.";
      return;
    }
    const url = normalizeUrl(raw);
    if (!url) {
      errors.links[i] = "http 나 https 로 시작하는 주소만 넣을 수 있습니다.";
      return;
    }
    if (lengthOf(label) > LIMIT.linkLabel) {
      errors.links[i] = `링크 이름은 ${LIMIT.linkLabel}자까지 넣을 수 있습니다.`;
      return;
    }
    links.push({ label: label || hostOf(url), url });
  });

  const bad =
    !!errors.name || !!errors.serviceName || !!errors.tagline || Object.keys(errors.links).length > 0;
  if (bad) return { patch: null, errors };

  return {
    errors,
    patch: {
      name: draft.name.trim() || null,
      serviceName: draft.serviceName.trim() || null,
      tagline: draft.tagline.trim() || null,
      logoUrl: draft.logoUrl,
      links,
    },
  };
}

type Props = {
  team: Team;
  draft: TeamDraft;
  onChange: (draft: TeamDraft) => void;
  onSubmit: (patch: TeamPatch) => void;
  onCancel: () => void;
  /** 지난 저장이 실패했을 때의 까닭. 쓰던 값과 함께 다시 열린다. */
  error: string;
  /** 자기 팀이 아닌 팀을 운영진이 고치는 중인가. */
  asStaff?: boolean;
  /** 처음에 초점을 둘 칸. */
  focus?: FocusField;
  /** 시트 안에 놓일 때. 위아래 여백을 시트가 정한다. */
  inSheet?: boolean;
};

export default function TeamForm({
  team,
  draft,
  onChange,
  onSubmit,
  onCancel,
  error,
  asStaff = false,
  focus,
  inSheet = false,
}: Props) {
  const { store } = useDemoday();
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // 열릴 때 한 번, 채우러 온 칸에 초점을 둔다. 로고는 고르는 단추가 그 칸이다.
  useEffect(() => {
    const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${focus ?? "name"}"]`);
    el?.focus({ preventScroll: inSheet });
    // 열릴 때만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [errors, setErrors] = useState<Errors>({ links: {} });
  const [uploading, setUploading] = useState(false);
  const [logoBad, setLogoBad] = useState("");

  const set = (patch: Partial<TeamDraft>) => onChange({ ...draft, ...patch });
  const logo = safeImage(draft.logoUrl);

  const pickLogo = async (file: File | undefined) => {
    if (!file) return;
    setLogoBad("");
    if (!file.type.startsWith("image/")) {
      setLogoBad("사진 파일만 올릴 수 있습니다.");
      return;
    }
    if (file.size > LOGO_MAX) {
      setLogoBad("로고는 5MB 까지 올릴 수 있습니다.");
      return;
    }
    setUploading(true);
    try {
      const { url } = await store.uploadFile(file);
      set({ logoUrl: url });
    } catch (e) {
      setLogoBad(e instanceof Error ? e.message : "로고를 올리지 못했습니다.");
    } finally {
      setUploading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const checked = checkDraft(draft);
    setErrors(checked.errors);
    if (checked.patch) onSubmit(checked.patch);
  };

  const setLink = (i: number, patch: Partial<TeamDraft["links"][number]>) =>
    set({ links: draft.links.map((row, at) => (at === i ? { ...row, ...patch } : row)) });

  const count = (value: string, max: number) => `${lengthOf(value)}/${max}`;

  return (
    <S.Form ref={formRef} onSubmit={submit} noValidate aria-label="팀 정보 고치기" $inSheet={inSheet}>
      <S.FormTitle>{asStaff ? "운영진으로 고치기" : "팀 정보 고치기"}</S.FormTitle>
      {asStaff && (
        <S.StaffNote>
          {`${team.name?.trim() || `팀 ${team.number}`}의 정보입니다. 이 팀에 속하지 않았지만 운영진이라 고칠 수 있습니다. 저장하면 이 팀이 보는 화면도 바로 바뀝니다.`}
        </S.StaffNote>
      )}

      <S.LogoEdit>
        {logo ? (
          <S.Tile $size={96}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="지금 로고" />
          </S.Tile>
        ) : (
          <S.LogoEmpty $size={96} aria-hidden>
            <ImageSquare size={30} />
          </S.LogoEmpty>
        )}
        <div>
          {/* 브라우저의 파일 단추는 숨기고 우리 단추로 연다. */}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              void pickLogo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <S.LogoButtons>
            <S.SmallButton
              type="button"
              data-field="logo"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? "올리는 중…" : logo ? "로고 바꾸기" : "로고 올리기"}
            </S.SmallButton>
            {logo && !uploading && (
              <S.SmallButton type="button" onClick={() => set({ logoUrl: null })}>
                지우기
              </S.SmallButton>
            )}
          </S.LogoButtons>
          {logoBad ? (
            <S.FieldBad role="alert">{logoBad}</S.FieldBad>
          ) : (
            <p>정사각형에 가깝고 배경이 투명한 PNG 나 SVG 가 좋습니다. 5MB 까지 올릴 수 있습니다.</p>
          )}
        </div>
      </S.LogoEdit>

      <S.Field>
        <label htmlFor="team-name">
          팀 이름 <span>{count(draft.name, LIMIT.name)}</span>
        </label>
        <S.Input
          id="team-name"
          data-field="name"
          value={draft.name}
          maxLength={LIMIT.name}
          placeholder={`비우면 ${numberName(team.number)} 부릅니다`}
          autoComplete="off"
          $bad={!!errors.name}
          aria-invalid={!!errors.name}
          onChange={(e) => set({ name: e.target.value })}
        />
        {errors.name && <S.FieldBad role="alert">{errors.name}</S.FieldBad>}
      </S.Field>

      <S.Field>
        <label htmlFor="team-service">
          서비스 이름 <span>{count(draft.serviceName, LIMIT.serviceName)}</span>
        </label>
        <S.Input
          id="team-service"
          data-field="serviceName"
          value={draft.serviceName}
          maxLength={LIMIT.serviceName}
          placeholder="만들고 있는 서비스의 이름"
          autoComplete="off"
          $bad={!!errors.serviceName}
          aria-invalid={!!errors.serviceName}
          onChange={(e) => set({ serviceName: e.target.value })}
        />
        {errors.serviceName && <S.FieldBad role="alert">{errors.serviceName}</S.FieldBad>}
      </S.Field>

      <S.Field>
        <label htmlFor="team-tagline">
          솔루션 한 줄 소개 <span>{count(draft.tagline, LIMIT.tagline)}</span>
        </label>
        <S.Input
          id="team-tagline"
          data-field="tagline"
          value={draft.tagline}
          maxLength={LIMIT.tagline}
          placeholder="예: 강의 녹음을 시험용 요약 노트로 바꿔 줍니다"
          autoComplete="off"
          $bad={!!errors.tagline}
          aria-invalid={!!errors.tagline}
          onChange={(e) => set({ tagline: e.target.value })}
        />
        {errors.tagline ? (
          <S.FieldBad role="alert">{errors.tagline}</S.FieldBad>
        ) : (
          <S.FieldHint>누구의 어떤 문제를 어떻게 푸는지 한 문장으로 적습니다. 팀 목록과 팀 화면에 그대로 보입니다.</S.FieldHint>
        )}
      </S.Field>

      <S.Field>
        <p>
          링크 <span>서비스, 랜딩 페이지, 인스타그램 같은 주소 · {LIMIT.links}개까지</span>
        </p>
        {draft.links.map((row, i) => (
          <React.Fragment key={i}>
            <S.LinkRow>
              <S.Input
                value={row.label}
                maxLength={LIMIT.linkLabel}
                placeholder="이름"
                aria-label={`링크 ${i + 1} 이름`}
                autoComplete="off"
                onChange={(e) => setLink(i, { label: e.target.value })}
              />
              <S.Input
                value={row.url}
                placeholder="https://"
                aria-label={`링크 ${i + 1} 주소`}
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="off"
                $bad={!!errors.links[i]}
                aria-invalid={!!errors.links[i]}
                onChange={(e) => setLink(i, { url: e.target.value })}
              />
              <S.IconButton
                type="button"
                aria-label={`링크 ${i + 1} 지우기`}
                onClick={() => {
                  set({ links: draft.links.filter((_, at) => at !== i) });
                  // 줄 번호가 당겨지므로 줄마다 달아 둔 알림은 지운다. 저장할 때 다시 본다.
                  setErrors((prev) => ({ ...prev, links: {} }));
                }}
              >
                <X size={18} />
              </S.IconButton>
            </S.LinkRow>
            {errors.links[i] && (
              <S.FieldBad role="alert" style={{ marginTop: -1, marginBottom: 10 }}>
                {errors.links[i]}
              </S.FieldBad>
            )}
          </React.Fragment>
        ))}
        {draft.links.length < LIMIT.links && (
          <S.SmallButton
            type="button"
            onClick={() => set({ links: [...draft.links, { label: "", url: "" }] })}
          >
            <Plus size={16} weight="bold" />
            링크 더하기
          </S.SmallButton>
        )}
      </S.Field>

      <S.FormFoot>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <p>
            {asStaff
              ? "운영진으로 고칩니다. 저장하면 이 팀과 모든 학회원의 화면에 바로 반영됩니다."
              : "저장하면 모든 학회원의 화면에 바로 반영됩니다."}
          </p>
        )}
        <div>
          <R.Plain type="button" onClick={onCancel}>
            취소
          </R.Plain>
          <R.Go type="submit" disabled={uploading}>
            저장
          </R.Go>
        </div>
      </S.FormFoot>
    </S.Form>
  );
}
