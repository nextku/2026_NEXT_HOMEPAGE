import React, { useEffect, useId, useRef, useState } from "react";
import styled from "styled-components";

/**
 * 떠 있는 조작 층의 유리.
 *
 * 어디서나: 뒤를 흐리고, 채도를 올리고, 위쪽 가장자리에 빛을 얹는다.
 * Chromium 에서만: 가장자리에서 뒤 그림이 안쪽으로 휜다(굴절). backdrop-filter 에
 * SVG 필터를 받는 엔진이 그쪽뿐이고, 사파리는 문법만 받아들이고 아무것도 그리지
 * 않아서 @supports 로는 가릴 수 없다. 그래서 엔진을 직접 확인한다.
 *
 * 내비게이션과 편집 도구에만 쓴다. 본문에는 쓰지 않는다(DESIGN.md 9).
 */

type Map = { url: string; w: number; h: number; scale: number };

/**
 * 굴절 지도를 그린다.
 *
 * 가운데는 중립 회색(안 움직임), 가장자리로 갈수록 안쪽을 가리키는 벡터가
 * 길어진다. feDisplacementMap 이 그 벡터만큼 뒤 그림을 끌어온다 - 두꺼운 유리
 * 가장자리가 하는 일이다.
 */
function buildMap(w: number, h: number, radius: number): Map {
  const bevel = Math.max(6, Math.min(radius, 16));
  const reach = Math.min(20, radius * 0.9);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { url: "", w, h, scale: 0 };

  const img = ctx.createImageData(w, h);
  const hw = w / 2;
  const hh = h / 2;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const px = x + 0.5 - hw;
      const py = y + 0.5 - hh;
      // 둥근 사각형까지의 부호 있는 거리와 바깥 방향
      const qx = Math.abs(px) - (hw - radius);
      const qy = Math.abs(py) - (hh - radius);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const outside = Math.hypot(ox, oy);
      const d = outside + Math.min(Math.max(qx, qy), 0) - radius;
      let nx = 0;
      let ny = 0;
      if (outside > 0) {
        nx = (ox / outside) * Math.sign(px);
        ny = (oy / outside) * Math.sign(py);
      } else if (qx > qy) {
        nx = Math.sign(px);
      } else {
        ny = Math.sign(py);
      }
      const t = Math.min(1, Math.max(0, -d / bevel));
      const m = (1 - t) ** 3; // 가장자리에서 빨리 사그라든다
      const i = (y * w + x) * 4;
      img.data[i] = 128 - nx * m * 127;
      img.data[i + 1] = 128 - ny * m * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { url: canvas.toDataURL(), w, h, scale: reach * 2 };
}

const isChromium = () => {
  const brands = (
    navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }
  ).userAgentData?.brands;
  return !!brands?.some((b) => b.brand === "Chromium");
};

const Surface = styled.div<{ $filter?: string }>`
  position: relative;
  background: var(--glass);
  -webkit-backdrop-filter: blur(16px) saturate(170%);
  backdrop-filter: ${(p) =>
    p.$filter ? `${p.$filter} blur(10px) saturate(170%)` : "blur(16px) saturate(170%)"};
  box-shadow:
    inset 0 1px 0 var(--glass-rim),
    inset 0 0 0 1px rgba(128, 128, 128, 0.14),
    0 2px 6px rgba(0, 0, 0, 0.06),
    0 14px 36px rgba(0, 0, 0, 0.12);

  /* 투명도를 줄이라고 했거나 대비를 높이라고 한 사람에게는 유리를 쓰지 않는다. */
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    background: var(--glass-solid);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: inset 0 0 0 1px var(--line-strong);
  }
`;

type Props = React.HTMLAttributes<HTMLDivElement> & {
  as?: "div" | "nav";
  /** 가장자리 굴절. 크기가 바뀔 때마다 지도를 다시 그리므로 내비처럼 고정된 것에만. */
  refract?: boolean;
};

export default function Glass({ refract = false, children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const id = `dd-g${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [map, setMap] = useState<Map | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!refract || !el || !isChromium()) return;
    if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

    const update = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (w < 8 || h < 8) return;
      const radius = Math.min(
        parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2,
        h / 2,
        w / 2,
      );
      setMap(buildMap(w, h, radius));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [refract]);

  return (
    <Surface ref={ref} $filter={map?.url ? `url(#${id})` : undefined} {...rest}>
      {map?.url ? (
        <svg
          aria-hidden
          width="0"
          height="0"
          style={{ position: "absolute", pointerEvents: "none" }}
        >
          <filter
            id={id}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map.url}
              x="0"
              y="0"
              width={map.w}
              height={map.h}
              result="map"
              preserveAspectRatio="none"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={map.scale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      ) : null}
      {children}
    </Surface>
  );
}
