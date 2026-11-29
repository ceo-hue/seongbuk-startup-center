/**
 * User Detail API - HOVCS 2.0 Conservative Core 적용
 */

import { requireAdmin } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { ApiError } from "@/lib/core/communication/api-error";
import { logDataUpdate, logDataDelete } from "@/lib/core/audit/audit-logger";
import { getUserFromRequest } from "@/lib/auth";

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

  const { role, isVerified, emailVerified } = await request.json();

  // Validate role if provided
  const validRoles = ["USER", "RESIDENT_COMPANY", "GRADUATED_COMPANY", "ADMIN"];
  if (role && !validRoles.includes(role)) {
    return NextResponse.json(
      { error: "유효하지 않은 역할입니다." },
      { status: 400 }
    );
  }

  // 관리자가 자기 자신의 관리자 권한을 실수로 내려 잠기는 일을 막는다
  const me = getUserFromRequest(request);
  if (me?.userId === id && role !== undefined && role !== "ADMIN") {
    return NextResponse.json({ error: "자기 자신의 관리자 권한은 바꿀 수 없습니다." }, { status: 400 });
  }

  // Update user
  const updateData: any = {};
  if (role !== undefined) updateData.role = role;
  if (isVerified !== undefined) updateData.isVerified = isVerified;
  // 관리자가 이메일 인증을 대신 처리 (메일을 못 받는 회원용)
  if (emailVerified === true) {
    updateData.emailVerifiedAt = new Date();
    updateData.emailVerifyToken = null;
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isVerified: true,
      emailVerifiedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // 감사 로그 기록 (중요한 권한 변경)
  const admin = getUserFromRequest(request);
  await logDataUpdate('User', user.id, admin?.userId, admin?.name, {
    updatedFields: Object.keys(updateData),
    role: user.role,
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
    return NextResponse.json({ error: "자기 자신의 계정은 삭제할 수 없습니다." }, { status: 400 });
  }

  await prisma.user.delete({
    where: { id },
  });

  // 감사 로그 기록 (중요한 사용자 삭제)
  const admin = getUserFromRequest(request);
  await logDataDelete('User', id, admin?.userId, admin?.name);

  return NextResponse.json({ message: "사용자가 삭제되었습니다." });
});
