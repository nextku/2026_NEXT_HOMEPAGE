# NEXT 15기 데모데이 사이트 (출항, SHIP)

`www.next-ku.com/demoday` 로 나가는 데모데이 공개 사이트다. 홈페이지와 같은 레포에 있지만 따로 빌드되는 별개의 앱이다.

홈페이지는 Next 13(pages router)과 styled-components 를 쓰고, 이 폴더는 Next 16(App Router), React 19, Tailwind CSS 4 를 쓴다. 한 앱이 두 버전을 같이 쓸 수 없어서 폴더를 나눴다. 레포 루트의 `tsconfig.json` 과 `.dockerignore` 는 이 폴더를 빼고 본다.

## 실행

이 폴더 안에서 pnpm 으로 돌린다. 루트의 `npm install` 과는 상관없다.

```bash
cd demoday
pnpm install
pnpm dev
```

`http://localhost:3000/demoday` 에서 열린다. 사이트 전체가 `/demoday` 아래에 있다(`next.config.ts` 의 `basePath`).

## 고칠 곳

- 일시, 장소, 연사, 타임테이블, 참가 팀 같은 내용: `src/lib/event.ts`
- 디자인 규칙: `DESIGN.md`. 화면을 고치기 전에 이 문서를 먼저 고친다.
- 참관 신청 주소: 환경 변수 `NEXT_PUBLIC_REGISTRATION_URL`. 비어 있으면 버튼이 "신청 준비 중"으로 나온다.

## 공유 미리보기 그림

링크를 메신저나 SNS에 붙이면 뜨는 그림은 `src/app/opengraph-image.jpg`(1200 x 630)다. 원본은 개발 서버에서만 열리는 화면 `src/app/og-card/` 이고, 표지와 같은 사진과 서체를 쓴다. 날짜나 장소는 `src/lib/event.ts` 를 따라 바뀌므로, 바꾼 뒤에는 다시 찍어 파일을 갈아 끼운다.

```bash
pnpm dev --port 3211
```

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=8000 --screenshot=og.png http://localhost:3211/demoday/og-card
```

```bash
sips -s format jpeg -s formatOptions 90 og.png --out src/app/opengraph-image.jpg
```

그림에 대한 설명(읽는 프로그램용)은 `src/app/opengraph-image.alt.txt` 에 있다. 그림의 글이 바뀌면 같이 고친다.

## 배포

Vercel 프로젝트를 홈페이지와 따로 두고 Root Directory 를 `demoday` 로 잡는다. 홈페이지 쪽 `next.config.js` 가 `/demoday` 요청을 이 프로젝트로 넘긴다.
