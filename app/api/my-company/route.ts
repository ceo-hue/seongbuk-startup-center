/**
 * 우리 기업 — 기업 회원(입주·졸업)이 자기 회사의 공개 소개 카드를 보고 고친다.
 * 이름·구분(입주/졸업)·공개 여부는 관리자만 바꿀 수 있다.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { MEMBER_EDITABLE, cleanCompanyInput, parseCompany } from "@/lib/company";
import { logDataUpdate } from "@/lib/core/audit/audit-logger";

async function myCompany(request: NextRequest) {
  const session = getUserFromRequest(request);
  if (!session) return { error: NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 }) };
  const me = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, role: true, companyId: true },
  });
  if (!me) return { error: NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 }) };
  if (me.role !== "RESIDENT_COMPANY" && me.role !== "GRADUATED_COMPANY") {
    return { error: NextResponse.json({ error: "입주·졸업기업 회원만 이용할 수 있어요." }, { status: 403 }) };
  }
  if (!me.companyId) {
    return { error: NextResponse.json({ error: "아직 연결된 기업 카드가 없어요. 센터에 연결을 요청해 주세요.", code: "NO_COMPANY" }, { status: 404 }) };
  }
  return { me };
}

export async function GET(request: NextRequest) {
  const r = await myCompany(request);
  if ("error" in r) return r.error;
  const company = await prisma.company.findUnique({ where: { id: r.me.companyId! } });
  if (!company) return NextResponse.json({ error: "기업 카드를 찾을 수 없어요.", code: "NO_COMPANY" }, { status: 404 });
  return NextResponse.json(parseCompany(company));
}

export async function PATCH(request: NextRequest) {
  const r = await myCompany(request);
  if ("error" in r) return r.error;
  const body = await request.json().catch(() => ({}));
  const data = cleanCompanyInput(body, MEMBER_EDITABLE);
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "바꿀 내용이 없어요." }, { status: 400 });
  }
  if ("website" in body && body.website && data.website === undefined) {
    return NextResponse.json({ error: "홈페이지 주소 형식을 확인해 주세요. (예: www.company.com)" }, { status: 400 });
  }
  const company = await prisma.company.update({ where: { id: r.me.companyId! }, data });
  await logDataUpdate("Company", company.id, r.me.id, r.me.name, { by: "member", fields: Object.keys(data) });
  return NextResponse.json(parseCompany(company));
}
