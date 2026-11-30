// 공개 화면(서버 컴포넌트)용 데이터 읽기.
// API 라우트와 같은 규칙을 쓴다: 로그인 쿠키(token)로 회원 등급을 확인하고 visibility로 거른다.
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { canAccessContent, type UserRole, type Visibility } from "@/lib/permissions";
import { compareNoticeDates } from "@/lib/notices";
import { SEAT_STATUSES, applyWindow, type ApplyWindowInput } from "@/lib/application-status";

export interface Viewer {
  userId: number;
  name: string;
  role: UserRole;
}

export async function getViewer(): Promise<Viewer | null> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  // 등급은 토큰이 아니라 DB의 지금 값으로 (권한을 내린 뒤 남은 토큰으로 회원 전용 내용을 보는 일을 막는다)
  const user = await prisma.user.findUnique({ where: { id: payload.userId }, select: { name: true, role: true } });
  return user ? { userId: payload.userId, name: user.name, role: user.role as UserRole } : null;
}

export function parseList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim() !== "") : [];
  } catch {
    return [];
  }
}

const visible = (role: UserRole | null, v: string) => canAccessContent(role, v as Visibility);

// ---------- 공지·소식 ----------
export async function listNotices(role: UserRole | null, category?: string) {
  const rows = await prisma.notice.findMany();
  return rows
    .filter((n) => visible(role, n.visibility))
    .filter((n) => !category || n.category === category)
    .sort(compareNoticeDates)
    .map((n) => ({ ...n, images: parseList(n.images), files: parseList(n.files) }));
}

export type NoticeItem = Awaited<ReturnType<typeof listNotices>>[number];

export async function getNotice(id: number, role: UserRole | null) {
  const n = await prisma.notice.findUnique({ where: { id } });
  if (!n) return { notice: null, locked: false };
  if (!visible(role, n.visibility)) return { notice: null, locked: true };
  const updated = await prisma.notice.update({ where: { id }, data: { views: { increment: 1 } } });
  return { notice: { ...updated, images: parseList(updated.images), files: parseList(updated.files) }, locked: false };
}

// ---------- 프로그램 ----------
const LEGACY_PROGRAM_EXAMPLES = new Map([
  ["기초 창업 이해 과정", "linear-gradient(145deg, #7AB8FF40, #FF8DB240)"],
  ["기술·디지털 전환 과정", "linear-gradient(145deg, #FFC77840, #8AFFC740)"],
  ["멘토링·코칭 프로그램", "linear-gradient(145deg, #B788FF40, #78FFE340)"],
  ["네트워크 & 밋업", "linear-gradient(145deg, #FF7A7A40, #7AE0FF40)"],
]);

export function isLegacyProgramExample(program: { title: string; gradient: string; startDate: string | null; endDate: string | null }) {
  return !program.startDate && !program.endDate && LEGACY_PROGRAM_EXAMPLES.get(program.title) === program.gradient;
}

export async function listPrograms(role: UserRole | null) {
  const rows = await prisma.program.findMany({ orderBy: { createdAt: "asc" } });
  return rows.filter((p) => visible(role, p.visibility) && !isLegacyProgramExample(p)).map((p) => ({ ...p, images: parseList(p.images) }));
}

export type ProgramItem = Awaited<ReturnType<typeof listPrograms>>[number];

export async function getProgram(id: number, role: UserRole | null) {
  const p = await prisma.program.findUnique({ where: { id } });
  if (!p) return { program: null, locked: false };
  if (!visible(role, p.visibility)) return { program: null, locked: true };
  return { program: { ...p, images: parseList(p.images) }, locked: false };
}

export async function getMyApplication(userId: number, programId: number) {
  return prisma.application.findFirst({ where: { userId, programId }, orderBy: { createdAt: "desc" } });
}

/** 지금 신청할 수 있는지 (신청 기간·정원) — lib/application-status.ts applyWindow */
export async function getApplyWindow(program: { id: number } & ApplyWindowInput) {
  const taken = await prisma.application.count({ where: { programId: program.id, status: { in: SEAT_STATUSES } } });
  return applyWindow(program, taken);
}

// ---------- 입주·졸업기업 ----------
// 공개 화면: 공개(published)된 카드만
export async function listCompanies() {
  const rows = await prisma.company.findMany({ where: { published: true }, orderBy: { createdAt: "asc" } });
  return rows.map((c) => ({ ...c, images: parseList(c.images), achievements: parseList(c.achievements) }));
}

export type CompanyItem = Awaited<ReturnType<typeof listCompanies>>[number];

export async function getCompany(id: number) {
  const c = await prisma.company.findUnique({ where: { id } });
  return c && c.published ? { ...c, images: parseList(c.images), achievements: parseList(c.achievements) } : null;
}

export function isGraduated(c: { kind?: string | null; tag: string; year: string | null }) {
  if (c.kind) return c.kind === "GRADUATED";
  return /졸업|성장/.test(c.tag) || /졸업/.test(c.year ?? "");
}

// ---------- 협력기관 ----------
export async function listPartners() {
  return prisma.partner.findMany({ orderBy: { createdAt: "asc" } });
}

// ---------- 페이지 제목 (조회수를 올리지 않는 가벼운 조회) ----------
export async function titleFor(kind: "notice" | "program" | "company", id: number | null): Promise<string | null> {
  if (!id) return null;
  const role = (await getViewer())?.role ?? null;
  if (kind === "notice") {
    const n = await prisma.notice.findUnique({ where: { id }, select: { title: true, visibility: true } });
    return n && visible(role, n.visibility) ? n.title : null;
  }
  if (kind === "program") {
    const p = await prisma.program.findUnique({ where: { id }, select: { title: true, visibility: true } });
    return p && visible(role, p.visibility) ? p.title : null;
  }
  const c = await prisma.company.findUnique({ where: { id }, select: { name: true, published: true } });
  return c?.published ? c.name : null;
}

// ---------- 공통 ----------
export function toId(raw: string) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function excerpt(text: string, len = 90) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > len ? flat.slice(0, len).trimEnd() + "…" : flat;
}

export function fileName(path: string) {
  // Supabase Storage 문서: ...?download=원래파일명 에 원래 이름이 들어 있다
  const dl = path.match(/[?&]download=([^&#]+)/);
  if (dl) {
    try {
      return decodeURIComponent(dl[1]);
    } catch {
      return dl[1];
    }
  }
  const last = path.split("?")[0].split("/").pop() || "파일";
  // 업로드 시 붙인 "타임스탬프-해시" 접두어는 떼고 보여준다
  return decodeURIComponent(last.replace(/^\d{10,}-[0-9a-f]{8,}[-_.]?/i, "") || last);
}
