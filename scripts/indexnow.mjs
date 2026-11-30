/**
 * 바뀐 주소를 검색엔진에 바로 알린다(IndexNow).
 *
 * 빙, 네이버, 얀덱스 등이 함께 쓰는 규약이다. 주소 목록을 한 번 보내면 참여한
 * 검색엔진이 나눠 받는다. 검색엔진 계정에 로그인할 필요가 없고, 이 사이트가 보낸
 * 것임은 public/ 에 올려 둔 키 파일로 확인한다. 키는 비밀이 아니다.
 *
 * 배포가 끝난 뒤에 손으로 돌린다: npm run indexnow
 * 빌드에 묶지 않은 이유: 미리보기 배포 때마다 검색엔진을 부르게 된다.
 * 구글은 이 규약을 쓰지 않는다. 구글은 서치 콘솔의 sitemap 으로 알린다.
 */
import { readFileSync } from "node:fs";

const HOST = "www.next-ku.com";
const KEY = "97cb0a4843d89aeb5aaf941eab954bed";

const sitemap = readFileSync(
  new URL("../public/sitemap-0.xml", import.meta.url),
  "utf8",
);
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const body = JSON.stringify({
  host: HOST,
  key: KEY,
  keyLocation: `https://${HOST}/${KEY}.txt`,
  urlList,
});

for (const endpoint of [
  "https://api.indexnow.org/indexnow",
  "https://searchadvisor.naver.com/indexnow",
]) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body,
  });
  // 200 은 접수, 202 는 접수했고 키 확인 중이라는 뜻이다.
  console.log(`${endpoint} → ${res.status} (${urlList.length}개 주소)`);
}
