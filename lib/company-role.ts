// 기업 회원(입주·졸업) 지정 — "기업 회원 승인"과 "회원 관리 → 역할 변경"이 같은 처리를 하도록 한 곳에 모았다.
// 등급을 바꾸면서 공개 화면의 기업 카드를 연결하고, 회원 정보(기업명·직책·연락처·사업자번호)를 채운다.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const COMPANY_ROLES = ["RESIDENT_COMPANY", "GRADUATED_COMPANY"] as const;
export type CompanyRole = (typeof COMPANY_ROLES)[number];

export const isCompanyRole = (role: unknown): role is CompanyRole =>
  (COMPANY_ROLES as readonly string[]).includes(String(role));

/** keep: 이미 연결된 카드 유지 / link: 기존 카드에 연결 / create: 새 카드를 비공개로 만듦 */
export type CompanyAction = "keep" | "link" | "create";

export interface CompanyAssignment {
  userId: number;
  role: CompanyRole;
  companyName: string;
  position?: string | null;
  phone?: string | null;
  businessNumber?: string | null;
  action?: unknown;
  companyId?: unknown;
}

export type PreparedAssignment =
  | { error: string; status: 400 | 404 | 409 }
  | { action: CompanyAction; companyId: number | null; input: CompanyAssignment };

/** DB를 바꾸기 전에 확인할 것: 사업자번호 중복, 연결할 카드, 카드 처리 방식 */
export async function prepareCompanyAssignment(input: CompanyAssignment): Promise<PreparedAssignment> {
  if (!input.companyName.trim()) return { error: "기업명을 적어 주세요.", status: 400 };

  if (input.businessNumber) {
    const dup = await prisma.user.findFirst({
      where: { businessNumber: input.businessNumber, NOT: { id: input.userId } },
      select: { id: true },
    });
    if (dup) return { error: "같은 사업자등록번호를 쓰는 다른 회원이 있어요. 확인 후 다시 처리해 주세요.", status: 409 };
  }

  const current = await prisma.user.findUnique({ where: { id: input.userId }, select: { companyId: true } });
  if (!current) return { error: "회원을 찾을 수 없습니다.", status: 404 };

  const wanted = ["keep", "link", "create"].includes(String(input.action)) ? (input.action as CompanyAction) : null;
  let action: CompanyAction = wanted ?? (current.companyId ? "keep" : "create");
  if (action === "keep" && !current.companyId) action = "create";

  let companyId: number | null = current.companyId;
  if (action === "link") {
    const target = Number(input.companyId);
    const exists = Number.isInteger(target) ? await prisma.company.findUnique({ where: { id: target }, select: { id: true } }) : null;
    if (!exists) return { error: "연결할 기업 카드를 골라 주세요.", status: 400 };
    companyId = exists.id;
  }
  return { action, companyId, input };
}

/** 트랜잭션 안에서 카드 연결과 회원 등급 변경을 함께 한다. 연결된 카드 id를 돌려준다. */
export async function applyCompanyAssignment(
  tx: Prisma.TransactionClient,
  { action, companyId, input }: Extract<PreparedAssignment, { action: CompanyAction }>
): Promise<number> {
  const kind = input.role === "GRADUATED_COMPANY" ? "GRADUATED" : "RESIDENT";
  let linked = companyId;
  if (action === "create" || !linked) {
    const created = await tx.company.create({
      data: {
        name: input.companyName.trim(),
        tag: "분야 입력 전",
        desc: `${input.companyName.trim()}의 소개를 준비하고 있어요.`,
        kind,
        published: false, // 기업 회원이 소개를 채우고 관리자가 공개할 때까지 숨김
      },
    });
    linked = created.id;
  } else {
    // 졸업 처리 등: 연결된 카드의 구분도 함께 바꾼다
    await tx.company.update({ where: { id: linked }, data: { kind } });
  }

  await tx.user.update({
    where: { id: input.userId },
    data: {
      role: input.role,
      canGrantAdmin: false,
      isVerified: true,
      company: input.companyName.trim(),
      companyId: linked,
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.phone ? { phone: input.phone } : {}),
      ...(input.businessNumber ? { businessNumber: input.businessNumber } : {}),
    },
  });
  return linked;
}
