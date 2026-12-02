import React, { useCallback, useEffect, useRef, useState } from "react";

import type { Team } from "lib/demoday/types";
import * as S from "styles/demoday/teams";

import { safeImage } from "./url";

/**
 * 팀 로고.
 *
 * 로고가 있으면 타일에, 없으면 팀 번호를 숫자로 보여준다(DESIGN.md 12).
 * 주소가 깨졌거나 받을 수 없는 주소일 때도 번호로 돌아간다 - 깨진 그림 표시가
 * 목록에 서 있는 것보다 낫다.
 *
 * 타일은 그림을 보고 둘 중 하나로 그린다.
 *   가득(full)  제 바탕이 있는 그림. 타일을 끝까지 채운다. 흰 면도 들여쓰기도 없다.
 *   오림(cut)   배경이 투명한 그림. 흰 타일 위에 조금 들여 놓는다 - 투명한 검정
 *               로고는 어두운 면에서 사라지기 때문이다.
 * 처음에는 모든 로고를 흰 타일에 들여 놓았는데, 제 바탕이 있는 로고 둘레에 흰 띠가
 * 생겨 지저분하다고 대표가 짚었다(2026-12-02).
 */

type Shape =
  | { kind: "full"; fit: "cover" | "contain"; ground: string }
  | { kind: "cut" };

const CUT: Shape = { kind: "cut" };

/** 한 번 본 그림의 모양. 화면을 옮겨도 다시 재지 않고, 그리는 순간 바로 맞는 모양으로 선다. */
const known = new Map<string, Shape>();
/** 픽셀을 읽게 해 주지 않는 곳의 그림. 읽으려는 표시 없이 다시 받는다. */
const closed = new Set<string>();

const SAMPLE = 24;
const SOLID = 235;

/**
 * 그림의 가장자리를 읽어 모양을 정한다.
 *
 * 네 변의 가운데가 모두 불투명하면 제 바탕이 있는 그림이다. 모서리만 투명한 것(둥글린
 * 앱 아이콘)도 여기에 든다 - 타일이 어차피 모서리를 둥글게 자른다. 정사각형에 가까우면
 * 가득 채우고, 길쭉하면 잘리지 않게 안에 맞춘 뒤 남는 자리를 그림의 가장자리 색으로 칠한다.
 */
function read(img: HTMLImageElement): Shape {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return CUT;

  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE;
  canvas.height = SAMPLE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return CUT;
  ctx.drawImage(img, 0, 0, SAMPLE, SAMPLE);
  // 다른 곳의 그림이 읽기를 막으면 여기서 던진다. 부른 쪽이 받는다.
  const px = ctx.getImageData(0, 0, SAMPLE, SAMPLE).data;
  const at = (x: number, y: number) => (y * SAMPLE + x) * 4;

  const last = SAMPLE - 1;
  const from = Math.round(SAMPLE * 0.25);
  const to = Math.round(SAMPLE * 0.75);
  let seen = 0;
  let solid = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = from; i < to; i += 1) {
    for (const [x, y] of [
      [i, 0],
      [i, last],
      [0, i],
      [last, i],
    ]) {
      const o = at(x, y);
      seen += 1;
      if (px[o + 3] >= SOLID) {
        solid += 1;
        r += px[o];
        g += px[o + 1];
        b += px[o + 2];
      }
    }
  }
  if (solid < seen * 0.94) return CUT;

  const corners = [at(0, 0), at(last, 0), at(0, last), at(last, last)].every((o) => px[o + 3] >= SOLID);
  const ratio = w / h;
  return {
    kind: "full",
    fit: ratio > 0.94 && ratio < 1.06 ? "cover" : "contain",
    ground: corners
      ? `rgb(${Math.round(r / solid)}, ${Math.round(g / solid)}, ${Math.round(b / solid)})`
      : "transparent",
  };
}

/** 로고 한 장을 타일에 그린다. 팀 목록과 팀 정보 고치기가 함께 쓴다. */
export function LogoTile({
  src,
  alt,
  size,
  onBroken,
}: {
  src: string;
  alt: string;
  size: number;
  onBroken?: () => void;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [, redraw] = useState(0);
  const shape = known.get(src);
  const open = !closed.has(src);

  const settle = useCallback(
    (img: HTMLImageElement) => {
      if (known.has(src)) return;
      let next: Shape = CUT;
      try {
        next = read(img);
      } catch {
        // 읽지 못한 그림은 어떤 바탕 위에서도 보이는 쪽으로 둔다.
      }
      known.set(src, next);
      redraw((n) => n + 1);
    },
    [src],
  );

  // 이미 받아 둔 그림은 받았다는 신호를 다시 보내지 않는다. 붙은 뒤에 한 번 더 본다.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth) settle(img);
  }, [settle, open]);

  return (
    <S.Tile
      $size={size}
      data-shape={shape?.kind}
      data-fit={shape?.kind === "full" ? shape.fit : undefined}
      style={shape?.kind === "full" ? ({ "--ground": shape.ground } as React.CSSProperties) : undefined}
    >
      {/* 로고는 우리 저장소의 임의 크기 파일이다. next/image 의 크기 지정이 맞지 않는다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        // 읽기 표시를 바꾸면 그림을 새로 받아야 한다. 요소를 새로 만든다.
        key={open ? "open" : "closed"}
        ref={ref}
        src={src}
        alt={alt}
        crossOrigin={open ? "anonymous" : undefined}
        onLoad={(e) => settle(e.currentTarget)}
        onError={() => {
          if (open) {
            // 읽기를 허락하지 않는 곳일 수 있다. 표시 없이 한 번 더 받아 본다.
            closed.add(src);
            known.set(src, CUT);
            redraw((n) => n + 1);
            return;
          }
          onBroken?.();
        }}
      />
    </S.Tile>
  );
}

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
      <LogoTile
        src={src}
        alt={`${team.name?.trim() || `팀 ${team.number}`} 로고`}
        size={size}
        onBroken={() => setBroken(src)}
      />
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
