/**
 * Companies API - HOVCS 2.0 Conservative Core 적용
 */

import { requireAdmin } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { validateRequired } from "@/lib/core/security/validation";
import { logInfo } from "@/lib/core/error/error-logger";
import { logDataCreate } from "@/lib/core/audit/audit-logger";
import { getUserFromRequest } from "@/lib/auth";

// GET: 모든 입주기업 조회
export const GET = withErrorHandler(async (request: NextRequest) => {
  // 관리자는 비공개 카드와 연결된 기업 회원까지, 그 외에는 공개 카드만
  const isAdmin = (await requireAdmin(request)) === null;
  const companies = await prisma.company.findMany({
    where: isAdmin ? {} : { published: true },
    orderBy: {
      createdAt: "desc",
    },
    include: isAdmin ? { members: { select: { id: true, name: true, email: true, role: true } } } : undefined,
  });

  // JSON 필드 파싱
  const parsedCompanies = companies.map((company) => ({
    ...company,
    achievements: company.achievements
      ? JSON.parse(company.achievements)
      : null,
    images: company.images ? JSON.parse(company.images) : [],
  }));

  await logInfo('Companies fetched', { count: parsedCompanies.length });

  return NextResponse.json(parsedCompanies);
});

// POST: 새 입주기업 생성
export const POST = withErrorHandler(async (request: NextRequest) => {
  // 관리자만 (lib/guards.ts)
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json();
  const { name, tag, desc, detailedDesc, year, achievements, website, logo, images, kind, published } = body;

  // 개발 환경에서는 검증 완화
  if (process.env.NODE_ENV === 'production') {
    validateRequired(body, ['name', 'tag', 'desc']);
  } else if (!name || !tag || !desc) {
    await logInfo('개발 모드 - 필수 필드 누락 경고', { body });
  }

  const company = await prisma.company.create({
    data: {
      name,
      tag,
      desc,
      detailedDesc,
      year,
      achievements: achievements ? JSON.stringify(achievements) : null,
      website,
      logo: logo || null,
      images: images && images.length > 0 ? JSON.stringify(images) : null,
      kind: kind === "GRADUATED" ? "GRADUATED" : "RESIDENT",
      published: published === undefined ? true : Boolean(published),
    },
  });

  // 감사 로그 기록
  const user = getUserFromRequest(request);
  await logDataCreate('Company', company.id, user?.userId, user?.name, {
    name: company.name,
    tag: company.tag
  });

  const parsedCompany = {
    ...company,
    achievements: company.achievements
      ? JSON.parse(company.achievements)
      : null,
    images: company.images ? JSON.parse(company.images) : [],
  };

  return NextResponse.json(parsedCompany, { status: 201 });
});
