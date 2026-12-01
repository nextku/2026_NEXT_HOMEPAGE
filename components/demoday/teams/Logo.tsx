import React, { useState } from "react";

import type { Team } from "lib/demoday/types";
import * as S from "styles/demoday/teams";

import { safeImage } from "./url";

/**
 * 팀 로고.
 *
 * 로고가 있으면 흰 타일 위에, 없으면 팀 번호를 숫자로 보여준다(DESIGN.md 12).
 * 주소가 깨졌거나 받을 수 없는 주소일 때도 번호로 돌아간다 - 깨진 그림 표시가
 * 목록에 서 있는 것보다 낫다.
 */
export default function TeamLogo({
  team,
  size,
  /** 로고가 없을 때 번호를 그릴지. 팀 소개 머리에서는 그리지 않는다. */
  fallback = true,
}: {
  team: Pick<Team, "logoUrl" | "number" | "name">;
  size: number;
  fallback?: boolean;
}) {
  const src = safeImage(team.logoUrl);
  const [broken, setBroken] = useState<string | null>(null);

  if (src && broken !== src) {
    return (
      <S.Tile $size={size}>
        {/* 로고는 우리 저장소의 임의 크기 파일이다. next/image 의 크기 지정이 맞지 않는다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${team.name?.trim() || `팀 ${team.number}`} 로고`}
          onError={() => setBroken(src)}
        />
      </S.Tile>
    );
  }
  if (!fallback) return null;
  return (
    <S.Numeral $size={size} aria-hidden>
      {team.number}
    </S.Numeral>
  );
}

/** 로고를 그릴 수 있는 팀인가. 머리의 칸 나눔을 정할 때 쓴다. */
export const hasLogo = (team: Pick<Team, "logoUrl">) => !!safeImage(team.logoUrl);
