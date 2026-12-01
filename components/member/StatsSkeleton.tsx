import React from "react";

import * as U from "styles/members/ui";

/**
 * 통계와 같은 조판의 자리 표시: 네 단계 막대, 그래프 한 덩이.
 *
 * 방문 통계와 홈커밍 통계가 같은 생김새라 함께 쓴다. 기간을 바꿀 때마다 화면이
 * 비었다 차는 대신, 같은 자리에 같은 모양이 잠깐 선다.
 */
export default function StatsSkeleton() {
  return (
    <div aria-busy="true">
      {[100, 34, 12, 6].map((w, i) => (
        <div key={i} style={{ marginBottom: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <U.Line $w="110px" $h={15} />
            <U.Line $w="56px" $h={20} />
          </div>
          <U.Line $w={`${w}%`} $h={6} style={{ marginTop: 12, borderRadius: 999 }} />
        </div>
      ))}
      <U.Line $w="88px" $h={15} style={{ marginTop: 44 }} />
      <U.Line $w="100%" $h={150} style={{ marginTop: 22, borderRadius: 14 }} />
    </div>
  );
}
