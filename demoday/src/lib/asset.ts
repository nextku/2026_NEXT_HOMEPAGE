/**
 * public 폴더의 파일 주소.
 *
 * 이 사이트는 www.next-ku.com/demoday 아래에서 열린다(next.config.ts 의 basePath).
 * Next 는 페이지 링크와 스크립트 주소에는 basePath 를 붙여 주지만, 직접 쓴 <img src> 에는
 * 붙여 주지 않는다. public 의 파일을 가리킬 때는 이 함수를 거친다.
 */
export function asset(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
