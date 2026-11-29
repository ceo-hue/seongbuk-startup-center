/**
 * Application Detail API - HOVCS 2.0 Conservative Core 적용
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireAdmin } from "@/lib/guards";
import { logWarning, logError } from "@/lib/core/error/error-logger";
import { logDataUpdate, logDataDelete } from "@/lib/core/audit/audit-logger";

// PATCH: 신청 상태 업데이트 (관리자 전용)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 관리자만 (DB에서 현재 역할 재확인 — lib/guards.ts)
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const user = getUserFromRequest(request)!;

    const { id: idString } = await params;
    const id = parseInt(idString);

    if (isNaN(id)) {
      return NextResponse.json(
        { error: '올바른 ID 형식이 아닙니다' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status } = body;
    const reviewNote = typeof body.reviewNote === "string" ? body.reviewNote.trim().slice(0, 500) || null : null;

    if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "상태 값이 올바르지 않습니다." }, { status: 400 });
    }
    const exists = await prisma.application.findUnique({ where: { id }, select: { id: true } });
    if (!exists) {
      return NextResponse.json({ error: "신청을 찾을 수 없습니다." }, { status: 404 });
    }

    // 다시 "검토 중"으로 돌리면 검토 기록을 비운다
    const reviewed = status !== "PENDING";
    const application = await prisma.application.update({
      where: { id },
      data: {
        status,
        reviewNote: reviewed ? reviewNote : null,
        reviewedAt: reviewed ? new Date() : null,
        reviewedBy: reviewed ? user.name : null,
      },
    });

    // 감사 로그 기록
    await logDataUpdate('Application', application.id, user.userId, user.name, {
      status: application.status,
      reviewedBy: application.reviewedBy
    });

    return NextResponse.json(application);
  } catch (error) {
    await logError(error, { route: '/api/applications/[id]', method: 'PATCH' });
    return NextResponse.json(
      { error: "신청 상태 업데이트에 실패했습니다." },
      { status: 500 }
    );
  }
}

// DELETE: 신청 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = getUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const { id: idString } = await params;
    const id = parseInt(idString);

    if (isNaN(id)) {
      return NextResponse.json(
        { error: '올바른 ID 형식이 아닙니다' },
        { status: 400 }
      );
    }

    // 본인 신청이거나 관리자인 경우만 삭제 가능
    const application = await prisma.application.findUnique({
      where: { id },
    });

    if (!application) {
      return NextResponse.json(
        { error: "신청을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    if (application.userId !== user.userId && user.role !== "ADMIN") {
      await logWarning('신청 삭제 거부 - 권한 부족', { userId: user.userId, applicationId: id });
      return NextResponse.json(
        { error: "권한이 없습니다." },
        { status: 403 }
      );
    }

    await prisma.application.delete({
      where: { id },
    });

    // 감사 로그 기록
    await logDataDelete('Application', id, user.userId, user.name);

    return NextResponse.json({ message: "신청이 삭제되었습니다." });
  } catch (error) {
    await logError(error, { route: '/api/applications/[id]', method: 'DELETE' });
    return NextResponse.json(
      { error: "신청 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}
