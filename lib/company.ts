// 기업 카드 입력값 정리 — 관리자 화면과 기업 회원의 "우리 기업" 화면이 함께 쓴다.
// 허용한 칸만 골라 길이를 제한하고, 목록(성과·사진)은 JSON 문자열로 바꾼다.

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const list = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === "string" && x.trim() !== "")
        .map((x) => x.trim().slice(0, maxLen))
        .slice(0, maxItems)
    : undefined;

/** 기업 회원이 직접 고칠 수 있는 칸 (이름·구분·공개 여부는 관리자만) */
export const MEMBER_EDITABLE = ["tag", "desc", "detailedDesc", "achievements", "website", "logo", "images"] as const;
/** 관리자는 전부 */
export const ADMIN_EDITABLE = ["name", "year", "kind", "published", ...MEMBER_EDITABLE] as const;

type Field = (typeof ADMIN_EDITABLE)[number];

export function cleanCompanyInput(body: Record<string, unknown>, allowed: readonly Field[]) {
  const data: Record<string, unknown> = {};
  const has = (k: Field) => allowed.includes(k) && body[k] !== undefined;

  if (has("name")) data.name = str(body.name, 100);
  if (has("year")) data.year = str(body.year, 50) || null;
  if (has("kind")) data.kind = body.kind === "GRADUATED" ? "GRADUATED" : "RESIDENT";
  if (has("published")) data.published = Boolean(body.published);
  if (has("tag")) data.tag = str(body.tag, 40);
  if (has("desc")) data.desc = str(body.desc, 300);
  if (has("detailedDesc")) data.detailedDesc = str(body.detailedDesc, 5000) || null;
  if (has("website")) {
    const w = str(body.website, 200) || "";
    data.website = w && /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}([/?#].*)?$/i.test(w) ? w : w ? undefined : null;
  }
  if (has("logo")) data.logo = str(body.logo, 500) || null;
  if (has("achievements")) {
    const a = list(body.achievements, 20, 200);
    data.achievements = a && a.length ? JSON.stringify(a) : null;
  }
  if (has("images")) {
    const imgs = list(body.images, 12, 500);
    data.images = imgs && imgs.length ? JSON.stringify(imgs) : null;
  }
  // 빈 문자열로 필수 칸을 지우는 것은 막는다
  for (const k of ["name", "tag", "desc"]) if (data[k] === "") delete data[k];
  for (const k of Object.keys(data)) if (data[k] === undefined) delete data[k];
  return data;
}

export function parseCompany<T extends { achievements: string | null; images: string | null }>(c: T) {
  const safe = (raw: string | null) => {
    if (!raw) return [];
    try {
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };
  return { ...c, achievements: safe(c.achievements), images: safe(c.images) };
}
