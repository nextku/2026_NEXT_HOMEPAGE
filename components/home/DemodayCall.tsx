import React from "react";
import * as H from "styles/home/style";
import * as S from "styles/home/season";
import Ship from "components/activities/archive/Ship";
import { SEASON } from "constants/season";

/**
 * 홈의 'Demo Day' 섹션.
 *
 * 'This Season' 의 사진 띠 바로 아래에 온다. 한 학기의 활동이 끝나는 자리가
 * 데모데이라서 순서가 그렇다. 칸 자체는 Archive 탭의 맨 끝과 같은 것이다
 * (components/activities/archive/Ship).
 *
 * 행사가 끝난 뒤에도 지우지 않는다. 다음 기수의 데모데이가 정해질 때까지
 * 지난 데모데이로 가는 문으로 남는다.
 */
export default function DemodayCall() {
  return (
    <S.Sequel>
      <S.Inner>
        <H.TextWrapper data-aos="fade">
          <span>
            <b>Demo Day</b>
          </span>
          <p>{SEASON.generation}기 여섯 팀의 최종 발표입니다.</p>
        </H.TextWrapper>
        <S.Feature data-aos="fade">
          <Ship sizes="(max-width: 48rem) 100vw, 800px" />
        </S.Feature>
      </S.Inner>
    </S.Sequel>
  );
}
