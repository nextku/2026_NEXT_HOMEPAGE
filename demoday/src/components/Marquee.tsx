import type { CSSProperties, ReactNode } from "react";

/**
 * 가로로 끝없이 흐르는 띠(globals.css 의 .marquee). 같은 묶음을 두 번 놓는다.
 * 둘째 묶음은 눈에만 보이는 복사본이다. 줄어든 움직임 설정이면 멈추고 손으로 넘긴다.
 */
export function Marquee({
  children,
  seconds = 60,
  gap = 14,
  reverse,
  className,
}: {
  children: ReactNode;
  seconds?: number;
  gap?: number;
  reverse?: boolean;
  className?: string;
}) {
  const style = { "--dur": `${seconds}s`, "--gap": `${gap}px` } as CSSProperties;
  return (
    <div className={`marquee${className ? ` ${className}` : ""}`} style={style}>
      <div className="marquee-track" data-rev={reverse ? "" : undefined}>
        <div className="marquee-group">{children}</div>
        <div className="marquee-group" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
