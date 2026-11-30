import React from "react";
import styled from "styled-components";
import { useRevealed } from "lib/useRevealed";

/**
 * 화면에 들어오면 자릿수마다 숫자판이 굴러 올라와 값에 멈춘다.
 *
 * "₩31,939,217" 이나 "12팀" 처럼 숫자 앞뒤에 글자가 붙은 문자열을 그대로 받는다.
 *
 * 처음에는 값 자체를 0 에서 목표까지 매 프레임 바꿔 썼다. 그렇게 하면 큰 숫자는
 * 앞자리가 프레임마다 통째로 바뀌어 깜빡이는 것처럼 보이고, 자릿수가 늘 때마다
 * 폭이 튄다. 숫자를 '바꾸는' 대신 '굴린다' — 자리마다 0~9 가 세로로 이어진 띠를
 * 두고 그 띠를 밀어 올린다. 움직임이 transform 하나라 끊기지 않고, 처음부터
 * 최종 자릿수만큼 자리를 잡고 있어 폭도 변하지 않는다.
 *
 * 곡선은 천천히 출발해 길게 감속한다. 실제 숫자판이 돌기 시작했다가 멈추는
 * 모양이다. 오른쪽 자리일수록 조금 늦게, 조금 더 오래 돌아 왼쪽부터 차례로 선다.
 */

/** 한 줄의 높이. 감싸는 글자의 line-height 와 같아야 숫자가 줄에 맞는다. */
const LINE = 1.15;
/** 띠를 두 바퀴 깔아 어느 숫자든 적어도 한 바퀴는 돌고 멈춘다. */
const REEL = [...Array(20)].map((_, i) => i % 10);

const Wrap = styled.span`
  display: inline-flex;
  font-variant-numeric: tabular-nums;
`;

/** 굴러가지 않는 글자(₩ , 팀). 숫자 칸과 높이·줄을 똑같이 맞춘다. */
const Static = styled.span`
  display: block;
  height: ${LINE}em;
  line-height: ${LINE};
`;

const Window = styled.span`
  display: block;
  height: ${LINE}em;
  overflow: hidden;
  /* 칸의 위아래 끝에서 숫자가 흐려지며 들어오고 나간다. 잘린 느낌이 없다. */
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 9%,
    #000 91%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 9%,
    #000 91%,
    transparent 100%
  );
`;

const Reel = styled.span<{ $to: number; $order: number; $on: boolean }>`
  display: flex;
  flex-direction: column;
  will-change: transform;
  transform: translate3d(
    0,
    ${({ $to, $on }) => ($on ? -(10 + $to) * LINE : 0)}em,
    0
  );
  transition: transform ${({ $order }) => 1900 + $order * 110}ms
    cubic-bezier(0.32, 0, 0.08, 1) ${({ $order }) => $order * 55}ms;

  & > span {
    display: block;
    height: ${LINE}em;
    line-height: ${LINE};
    text-align: center;
  }

  /* 움직임을 줄이도록 설정한 사람에게는 결과만 보여준다. */
  @media (prefers-reduced-motion: reduce) {
    transition: none;
    transform: translate3d(0, ${({ $to }) => -(10 + $to) * LINE}em, 0);
  }
`;

export default function CountUp({ value }: { value: string }) {
  const { ref, shown } = useRevealed<HTMLSpanElement>();
  let order = 0;

  return (
    /* 읽어주는 기기에는 굴러가는 숫자판이 아니라 최종값만 전한다. */
    <Wrap ref={ref} role="text" aria-label={value}>
      {value.split("").map((char, i) =>
        /\d/.test(char) ? (
          <Window key={i} aria-hidden="true">
            <Reel $to={Number(char)} $order={order++} $on={shown}>
              {REEL.map((digit, j) => (
                <span key={j}>{digit}</span>
              ))}
            </Reel>
          </Window>
        ) : (
          <Static key={i} aria-hidden="true">
            {char}
          </Static>
        ),
      )}
    </Wrap>
  );
}
