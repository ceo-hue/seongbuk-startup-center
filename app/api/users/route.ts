/**
 * Users API - HOVCS 2.0 Conservative Core 적용
 */

import { requireAdmin } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { logInfo } from "@/lib/core/error/error-logger";

export const GET = withErrorHandler(async (request: NextRequest) => {
  // 관리자만 (lib/guards.ts)
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      canGrantAdmin: true,
      company: true,
      companyId: true,
      phone: true,
      position: true,
      lastLoginAt: true,
      loginCount: true,
      _count: { select: { applications: true } },
      isVerified: true,
      emailVerifiedAt: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  await logInfo('Users fetched', { count: users.length });

  return NextResponse.json(users);
});
