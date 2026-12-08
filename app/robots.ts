// robots.txt — https://sssc.kr/robots.txt
// 검색엔진이 공개 화면은 모두 읽고, 관리·회원·계정 화면과 API는 건너뛰게 한다. 사이트맵 위치도 알려 준다.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/mypage", "/calendar", "/api/", "/login", "/register", "/verify-email", "/test-api"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
