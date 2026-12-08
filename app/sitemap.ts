// 사이트맵 — https://sssc.kr/sitemap.xml (구글 서치콘솔·네이버 서치어드바이저에 이 주소를 제출)
// 로그인 없이 누구나 볼 수 있는 화면만 담는다. 회원 전용·관리 화면과 예시 프로그램은 넣지 않는다.
// 요청이 올 때마다 DB에서 새로 만들므로, 소식·프로그램·기업을 올리면 자동으로 들어간다.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";
import { listCompanies, listNotices, listPrograms } from "@/lib/site-data";

export const dynamic = "force-dynamic";

const STATIC: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/news", priority: 0.9, changeFrequency: "daily" },
  { path: "/programs", priority: 0.9, changeFrequency: "weekly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/companies", priority: 0.8, changeFrequency: "weekly" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [notices, programs, companies] = await Promise.all([listNotices(null), listPrograms(null), listCompanies()]);

  return [
    ...STATIC.map(({ path, priority, changeFrequency }) => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency, priority })),
    ...notices.map((n) => ({ url: `${SITE_URL}/news/${n.id}`, lastModified: n.updatedAt, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...programs.map((p) => ({ url: `${SITE_URL}/programs/${p.id}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...companies.map((c) => ({ url: `${SITE_URL}/companies/${c.id}`, lastModified: c.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
