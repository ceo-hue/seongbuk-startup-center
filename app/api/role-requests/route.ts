/**
 * 기업 회원 승격 신청
 * GET  : 회원은 자기 신청 내역, 관리자는 전체(신청자 정보 포함)
 * POST : 로그인한 회원이 입주기업/졸업기업 회원으로 승격 신청
 *        - 일반 회원 → 입주기업 또는 졸업기업
 *        - 입주기업 → 졸업기업 (졸업 처리)
 *        - 검토 중인 신청이 있으면 새로 신청할 수 없음
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { logDataCreate } from "@/lib/core/audit/audit-logger";

const COMPANY_ROLES = ["RESIDENT_COMPANY", "GRADUATED_COMPANY"] as const;

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET(request: NextRequest) {
  const session = getUserFromRequest(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const me = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
  if (!me) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const isAdmin = me.role === "ADMIN";

  const list = await prisma.roleRequest.findMany({
    where: isAdmin ? {} : { userId: session.userId },
    orderBy: { createdAt: "desc" },
    include: isAdmin
      ? { user: { select: { id: true, email: true, name: true, role: true, company: true, phone: true, companyId: true } } }
      : undefined,
  });
  return NextResponse.json(list);
}

export async function POST(request: NextRequest) {
  const session = getUserFromRequest(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const me = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, role: true, name: true } });
  if (!me) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const requestedRole = String(body.requestedRole ?? "");
  const companyName = clean(body.companyName, 100);
  const position = clean(body.position, 50) || null;
  const phone = clean(body.phone, 30);
  const businessNumber = clean(body.businessNumber, 20).replace(/[^0-9-]/g, "") || null;
  const message = clean(body.message, 1000) || null;

  if (!(COMPANY_ROLES as readonly string[]).includes(requestedRole)) {
    return NextResponse.json({ error: "입주기업 또는 졸업기업 중에서 골라 주세요." }, { status: 400 });
  }
  if (me.role === "ADMIN") {
    return NextResponse.json({ error: "관리자 계정은 승격 신청을 할 수 없어요." }, { status: 400 });
  }
  if (me.role === requestedRole) {
    return NextResponse.json({ error: "이미 해당 등급의 회원이에요." }, { status: 400 });
  }
  if (me.role === "GRADUATED_COMPANY") {
    return NextResponse.json({ error: "졸업기업 회원은 다른 등급으로 신청할 수 없어요. 센터로 문의해 주세요." }, { status: 400 });
  }
  if (!companyName) return NextResponse.json({ error: "기업명을 적어 주세요." }, { status: 400 });
  if (!/^[0-9+\-() ]{8,}$/.test(phone)) return NextResponse.json({ error: "연락받을 전화번호를 적어 주세요." }, { status: 400 });

  const pending = await prisma.roleRequest.findFirst({ where: { userId: me.id, status: "PENDING" }, select: { id: true } });
  if (pending) {
    return NextResponse.json({ error: "검토 중인 신청이 있어요. 결과가 나온 뒤 다시 신청해 주세요." }, { status: 409 });
  }

  const created = await prisma.roleRequest.create({
    data: { userId: me.id, requestedRole, companyName, position, phone, businessNumber, message },
  });
  await logDataCreate("RoleRequest", created.id, me.id, me.name, { requestedRole, companyName });
  return NextResponse.json(created, { status: 201 });
}
