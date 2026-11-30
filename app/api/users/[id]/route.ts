/**
 * User Detail API - HOVCS 2.0 Conservative Core 적용
 *
 * 관리자 지정 권한(canGrantAdmin):
 * - 회원을 관리자로 만들기, 관리자를 다른 역할로 내리기, 관리자 계정 지우기,
 *   다른 관리자에게 지정 권한 주기·거두기는 이 권한이 있는 관리자만 할 수 있다.
 * - 일반 회원 ↔ 기업 회원 변경, 메일 인증 처리는 관리자면 누구나 할 수 있다.
 *
 * 기업 회원(입주·졸업)으로 바꿀 때는 "기업 회원 승인"과 똑같이 기업 카드를 연결하고(lib/company-role.ts),
 * 승인된 신청 기록을 하나 남긴다. 그래서 어느 길로 바꿔도 결과가 같다.
 */

import { requireAdmin } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { ApiError } from "@/lib/core/communication/api-error";
import { logDataUpdate, logDataDelete } from "@/lib/core/audit/audit-logger";
import { getUserFromRequest } from "@/lib/auth";
import { applyCompanyAssignment, isCompanyRole, prepareCompanyAssignment } from "@/lib/company-role";

const VALID_ROLES = ["USER", "RESIDENT_COMPANY", "GRADUATED_COMPANY", "ADMIN"];

function fail(status: 400 | 403 | 404 | 409, error: string) {
  return NextResponse.json({ error }, { status });
}

/** 요청한 관리자에게 관리자 지정 권한이 있는지 DB에서 확인한다. */
async function canGrant(request: NextRequest): Promise<boolean> {
  const me = getUserFromRequest(request);
  if (!me) return false;
  const row = await prisma.user.findUnique({ where: { id: me.userId }, select: { role: true, canGrantAdmin: true } });
  return row?.role === "ADMIN" && row.canGrantAdmin;
}

export const PATCH = withErrorHandler(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  // 관리자만 (lib/guards.ts)
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id: idString } = await params;
  const id = parseInt(idString);

  if (isNaN(id)) {
    return ApiError.validation('올바른 ID 형식이 아닙니다');
  }

  const body = await request.json().catch(() => ({}));
  const { role, isVerified, emailVerified, canGrantAdmin } = body;

  if (role !== undefined && !VALID_ROLES.includes(role)) {
    return fail(400, "유효하지 않은 역할입니다.");
  }
  if (canGrantAdmin !== undefined && typeof canGrantAdmin !== "boolean") {
    return fail(400, "관리자 지정 권한 값이 올바르지 않습니다.");
  }

  const target = await prisma.user.findUnique({ where: { id }, select: { role: true, canGrantAdmin: true, company: true, position: true, phone: true } });
  if (!target) return fail(404, "회원을 찾을 수 없습니다.");

  const me = getUserFromRequest(request);
  const isSelf = me?.userId === id;

  // 관리자가 자기 자신의 권한을 실수로 내려 잠기는 일을 막는다
  if (isSelf && role !== undefined && role !== "ADMIN") {
    return fail(400, "자기 자신의 관리자 권한은 바꿀 수 없습니다.");
  }
  if (isSelf && canGrantAdmin === false) {
    return fail(400, "자기 자신의 관리자 지정 권한은 거둘 수 없습니다.");
  }

  const touchesAdmin =
    (role !== undefined && role !== target.role && (role === "ADMIN" || target.role === "ADMIN")) ||
    (canGrantAdmin !== undefined && canGrantAdmin !== target.canGrantAdmin);
  if (touchesAdmin && !(await canGrant(request))) {
    return fail(403, "관리자를 지정하거나 내리는 일은 '관리자 지정 권한'이 있는 관리자만 할 수 있습니다.");
  }

  const nextRole = role ?? target.role;
  if (canGrantAdmin === true && nextRole !== "ADMIN") {
    return fail(400, "관리자 지정 권한은 관리자에게만 줄 수 있습니다.");
  }

  // 기업 회원으로 바뀌는 경우: 기업 카드 연결까지 함께 처리
  const becomesCompany = isCompanyRole(role) && role !== target.role;
  let prepared: Awaited<ReturnType<typeof prepareCompanyAssignment>> | null = null;
  if (becomesCompany) {
    const pending = await prisma.roleRequest.findFirst({ where: { userId: id, status: "PENDING" }, select: { id: true } });
    if (pending) {
      return fail(409, "이 회원이 보낸 기업 회원 신청이 검토를 기다리고 있어요. '기업 회원 승인' 탭에서 처리해 주세요.");
    }
    const companyName = typeof body.companyName === "string" && body.companyName.trim() ? body.companyName.trim().slice(0, 100) : target.company ?? "";
    prepared = await prepareCompanyAssignment({
      userId: id,
      role,
      companyName,
      action: body.companyAction,
      companyId: body.companyId,
    });
    if ("error" in prepared) return fail(prepared.status, prepared.error);
  }

  const updateData: {
    role?: string;
    canGrantAdmin?: boolean;
    isVerified?: boolean;
    emailVerifiedAt?: Date;
    emailVerifyToken?: null;
  } = {};
  if (role !== undefined && !becomesCompany) updateData.role = role;
  if (canGrantAdmin !== undefined) updateData.canGrantAdmin = canGrantAdmin;
  // 관리자에서 내려가면 지정 권한도 함께 없어진다
  if (nextRole !== "ADMIN" && target.canGrantAdmin) updateData.canGrantAdmin = false;
  if (isVerified !== undefined) updateData.isVerified = isVerified;
  // 관리자가 이메일 인증을 대신 처리 (메일을 못 받는 회원용)
  if (emailVerified === true) {
    updateData.emailVerifiedAt = new Date();
    updateData.emailVerifyToken = null;
  }

  const assignment = prepared && !("error" in prepared) ? prepared : null;
  const user = await prisma.$transaction(async (tx) => {
    if (assignment) {
      await applyCompanyAssignment(tx, assignment);
      // 승인 기록을 남긴다 (기업 회원 승인 탭의 "처리 완료" 목록에 함께 보인다)
      await tx.roleRequest.create({
        data: {
          userId: id,
          requestedRole: assignment.input.role,
          companyName: assignment.input.companyName,
          position: target.position,
          phone: target.phone ?? "",
          message: "관리자가 회원 관리에서 직접 지정",
          status: "APPROVED",
          reviewNote: "관리자가 회원 관리에서 직접 지정했어요.",
          reviewedAt: new Date(),
          reviewedBy: me?.name ?? null,
        },
      });
    }
    return tx.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      canGrantAdmin: true,
      company: true,
      companyId: true,
      isVerified: true,
      emailVerifiedAt: true,
      createdAt: true,
      updatedAt: true,
    },
    });
  });

  // 감사 로그 기록 (중요한 권한 변경)
  await logDataUpdate('User', user.id, me?.userId, me?.name, {
    updatedFields: [...Object.keys(updateData), ...(assignment ? ["role", "companyId"] : [])],
    companyAction: assignment?.action,
    role: user.role,
    canGrantAdmin: user.canGrantAdmin,
    isVerified: user.isVerified
  });

  return NextResponse.json(user);
});

export const DELETE = withErrorHandler(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  // 관리자만 (lib/guards.ts)
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id: idString } = await params;
  const id = parseInt(idString);

  if (isNaN(id)) {
    return ApiError.validation('올바른 ID 형식이 아닙니다');
  }

  // 관리자가 자기 계정을 지워 잠기는 일을 막는다
  if (getUserFromRequest(request)?.userId === id) {
    return fail(400, "자기 자신의 계정은 삭제할 수 없습니다.");
  }

  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) return fail(404, "회원을 찾을 수 없습니다.");
  if (target.role === "ADMIN" && !(await canGrant(request))) {
    return fail(403, "관리자 계정은 '관리자 지정 권한'이 있는 관리자만 지울 수 있습니다.");
  }

  await prisma.user.delete({
    where: { id },
  });

  // 감사 로그 기록 (중요한 사용자 삭제)
  const admin = getUserFromRequest(request);
  await logDataDelete('User', id, admin?.userId, admin?.name);

  return NextResponse.json({ message: "사용자가 삭제되었습니다." });
});
