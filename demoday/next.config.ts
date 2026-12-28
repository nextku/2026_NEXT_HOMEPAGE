import type { NextConfig } from "next";

/**
 * 이 사이트가 놓이는 자리. NEXT 사이트(www.next-ku.com)가 /demoday 로 온 요청을
 * 이 배포로 넘긴다. 두 사이트의 주소가 겹치지 않도록 페이지, 스크립트, 스타일이
 * 모두 /demoday 아래에서 나간다. 자리를 옮기려면 여기와 NEXT 사이트의 넘김 규칙을 함께 고친다.
 */
const basePath = "/demoday";

const nextConfig: NextConfig = {
  basePath,
  // 직접 쓴 <img src> 에는 basePath 가 붙지 않는다. src/lib/asset.ts 가 이 값을 읽어 붙인다.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // 배포 주소의 맨 위(/)에는 아무것도 없다. 이 배포로 바로 들어온 사람을 사이트로 보낸다.
  async redirects() {
    return [{ source: "/", destination: basePath, basePath: false, permanent: false }];
  },
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
