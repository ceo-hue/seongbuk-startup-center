/**
 * Applications API - HOVCS 2.0 Conservative Core 적용
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { canAccessContent, type UserRole, type Visibility } from "@/lib/permissions";
import { logInfo, logWarning, logError } from "@/lib/core/error/error-logger";
import { logDataCreate } from "@/lib/core/audit/audit-logger";

// GET: 신청 목록 조회
export async function GET(request: NextRequest) {
  try {
  const user = getUserFromRequest(request);

  if (!user) {
    return NextResponse.json(
      { error: "로그인이 필요합니다." },
      { status: 401 }
    );
  }

  // 관리자는 모든 신청 조회, 일반 사용자는 본인 신청만 조회
  const applications = await prisma.application.findMany({
    where: user.role === "ADMIN" ? {} : { userId: user.userId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          company: true,
          phone: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  await logInfo('신청 목록 조회', {
    userId: user.userId,
    role: user.role,
    count: applications.length
  });

  return NextResponse.json(applications);
  } catch (error) {
    await logError(error, { route: '/api/applications', method: 'GET' });
    return NextResponse.json(
      { error: "신청 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST: 새 신청 생성
export async function POST(request: NextRequest) {
  try {
  const user = getUserFromRequest(request);

  if (!user) {
    return NextResponse.json(
      { error: "로그인이 필요합니다." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const programId = Number(body.programId);
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) || null : null;

  // 프로그램은 DB에서 확인 (제목은 브라우저가 보낸 값을 믿지 않고 DB 값을 쓴다)
  if (!Number.isInteger(programId) || programId <= 0) {
    return NextResponse.json({ error: "신청할 프로그램을 확인해 주세요." }, { status: 400 });
  }
  const program = await prisma.program.findUnique({ where: { id: programId }, select: { title: true, visibility: true } });
  if (!program || !canAccessContent(user.role as UserRole, program.visibility as Visibility)) {
    return NextResponse.json({ error: "신청할 수 없는 프로그램입니다." }, { status: 404 });
  }

  // 같은 프로그램에 검토 중이거나 승인된 신청이 있으면 중복 신청을 막는다 (반려된 뒤 재신청은 허용)
  const existing = await prisma.application.findFirst({
    where: { userId: user.userId, programId, status: { in: ["PENDING", "APPROVED"] } },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ error: "이미 신청한 프로그램이에요. 마이페이지에서 상태를 확인해 주세요." }, { status: 409 });
  }

  const application = await prisma.application.create({
    data: {
      userId: user.userId,
      programId,
      programTitle: program.title,
      message,
    },
  });

  // 감사 로그 기록
  await logDataCreate('Application', application.id, user.userId, user.name, {
    programTitle: application.programTitle,
    programId: application.programId
  });

  return NextResponse.json(application, { status: 201 });
  } catch (error) {
    await logError(error, { route: '/api/applications', method: 'POST' });
    return NextResponse.json(
      { error: "신청 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
