/**
 * 기업 회원 승격 신청 처리
 * PATCH  : 관리자 — 검토 중인 신청을 승인(회원 등급·기업 정보 반영) 또는 반려(사유 필수)
 * DELETE : 신청자 본인(검토 중일 때 취소) 또는 관리자
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireAdmin } from "@/lib/guards";
import { logDataUpdate, logDataDelete } from "@/lib/core/audit/audit-logger";
import { applyCompanyAssignment, prepareCompanyAssignment, type CompanyRole } from "@/lib/company-role";

function toId(raw: string) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const admin = getUserFromRequest(request)!;

  const id = toId((await params).id);
  if (!id) return NextResponse.json({ error: "올바른 ID가 아닙니다." }, { status: 400 });

  const body = await request.json().catch(() => ({}));
  const status = String(body.status ?? "");
  const reviewNote = typeof body.reviewNote === "string" ? body.reviewNote.trim().slice(0, 500) || null : null;
  if (!["APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "승인 또는 반려만 할 수 있어요." }, { status: 400 });
  }
  if (status === "REJECTED" && !reviewNote) {
    return NextResponse.json({ error: "반려할 때는 신청자에게 보일 사유를 적어 주세요." }, { status: 400 });
  }

  const req = await prisma.roleRequest.findUnique({ where: { id } });
  if (!req) return NextResponse.json({ error: "신청을 찾을 수 없습니다." }, { status: 404 });
  if (req.status !== "PENDING") {
    return NextResponse.json({ error: "이미 처리된 신청이에요." }, { status: 409 });
  }

  const reviewed = { status, reviewNote, reviewedAt: new Date(), reviewedBy: admin.name };

  if (status === "APPROVED") {
    // 회원 관리의 "역할 변경"과 같은 처리 (lib/company-role.ts)
    const prepared = await prepareCompanyAssignment({
      userId: req.userId,
      role: req.requestedRole as CompanyRole,
      companyName: req.companyName,
      position: req.position,
      phone: req.phone,
      businessNumber: req.businessNumber,
      action: body.companyAction,
      companyId: body.companyId,
    });
    if ("error" in prepared) return NextResponse.json({ error: prepared.error }, { status: prepared.status });

    const { updated, companyId } = await prisma.$transaction(async (tx) => {
      const companyId = await applyCompanyAssignment(tx, prepared);
      const updated = await tx.roleRequest.update({ where: { id }, data: reviewed });
      return { updated, companyId };
    });
    await logDataUpdate("RoleRequest", id, admin.userId, admin.name, {
      status,
      requestedRole: req.requestedRole,
      userId: req.userId,
      companyAction: prepared.action,
      companyId,
    });
    return NextResponse.json({ ...updated, companyId, companyAction: prepared.action });
  }

  const updated = await prisma.roleRequest.update({ where: { id }, data: reviewed });
  await logDataUpdate("RoleRequest", id, admin.userId, admin.name, { status });
  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getUserFromRequest(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const id = toId((await params).id);
  if (!id) return NextResponse.json({ error: "올바른 ID가 아닙니다." }, { status: 400 });

  const req = await prisma.roleRequest.findUnique({ where: { id }, select: { userId: true, status: true } });
  if (!req) return NextResponse.json({ error: "신청을 찾을 수 없습니다." }, { status: 404 });

  const isAdmin = (await requireAdmin(request)) === null;
  if (!isAdmin) {
    if (req.userId !== session.userId) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
    if (req.status !== "PENDING") return NextResponse.json({ error: "검토 중인 신청만 취소할 수 있어요." }, { status: 400 });
  }

  await prisma.roleRequest.delete({ where: { id } });
  await logDataDelete("RoleRequest", id, session.userId, session.name);
  return NextResponse.json({ message: "신청을 취소했어요." });
}
