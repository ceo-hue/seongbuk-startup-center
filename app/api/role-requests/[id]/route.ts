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
    // 사업자등록번호는 회원끼리 겹칠 수 없음
    if (req.businessNumber) {
      const dup = await prisma.user.findFirst({
        where: { businessNumber: req.businessNumber, NOT: { id: req.userId } },
        select: { id: true },
      });
      if (dup) {
        return NextResponse.json({ error: "같은 사업자등록번호를 쓰는 다른 회원이 있어요. 확인 후 다시 처리해 주세요." }, { status: 409 });
      }
    }
    // 기업 카드 연결: keep(이미 연결된 카드 유지) / link(기존 카드에 연결) / create(새 카드를 비공개로 만듦)
    const kind = req.requestedRole === "GRADUATED_COMPANY" ? "GRADUATED" : "RESIDENT";
    const current = await prisma.user.findUnique({ where: { id: req.userId }, select: { companyId: true } });
    const action = ["keep", "link", "create"].includes(body.companyAction) ? body.companyAction : current?.companyId ? "keep" : "create";

    let companyId: number | null = current?.companyId ?? null;
    if (action === "link") {
      const target = Number(body.companyId);
      const exists = Number.isInteger(target) ? await prisma.company.findUnique({ where: { id: target }, select: { id: true } }) : null;
      if (!exists) return NextResponse.json({ error: "연결할 기업 카드를 골라 주세요." }, { status: 400 });
      companyId = exists.id;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (action === "create") {
        const created = await tx.company.create({
          data: {
            name: req.companyName,
            tag: "분야 입력 전",
            desc: `${req.companyName}의 소개를 준비하고 있어요.`,
            kind,
            published: false, // 기업 회원이 소개를 채우고 관리자가 공개할 때까지 숨김
          },
        });
        companyId = created.id;
      } else if (companyId) {
        // 졸업 승인 등: 연결된 카드의 구분도 함께 바꾼다
        await tx.company.update({ where: { id: companyId }, data: { kind } });
      }
      await tx.user.update({
        where: { id: req.userId },
        data: {
          role: req.requestedRole,
          isVerified: true,
          company: req.companyName,
          position: req.position,
          phone: req.phone,
          companyId,
          ...(req.businessNumber ? { businessNumber: req.businessNumber } : {}),
        },
      });
      return tx.roleRequest.update({ where: { id }, data: reviewed });
    });
    await logDataUpdate("RoleRequest", id, admin.userId, admin.name, {
      status,
      requestedRole: req.requestedRole,
      userId: req.userId,
      companyAction: action,
      companyId,
    });
    return NextResponse.json({ ...updated, companyId, companyAction: action });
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
