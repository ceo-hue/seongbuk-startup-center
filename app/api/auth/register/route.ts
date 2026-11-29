/**
 * Register API - HOVCS 2.0 Conservative Core 적용
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { ApiError } from "@/lib/core/communication/api-error";
import { emailVerificationEnabled, issueAndSendVerification, siteOrigin } from "@/lib/email-verification";
import { logInfo, logWarning } from "@/lib/core/error/error-logger";

export const POST = withErrorHandler(async (request: NextRequest) => {
  const body = await request.json();
  // 이메일은 앞뒤 공백을 없애고 소문자로 통일 (대소문자만 다른 중복 가입 방지)
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 50) : "";

  // Validate required fields (개발 환경에서는 경고만)
  if (process.env.NODE_ENV === 'production') {
    if (!email || !password || !name) {
      return ApiError.validation("이메일, 비밀번호, 이름은 필수 항목입니다.");
    }
  } else if (!email || !password || !name) {
    await logWarning('개발 모드 - 회원가입 필수 필드 누락', { email: !!email, password: !!password, name: !!name });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email && !emailRegex.test(email)) {
    return NextResponse.json(
      { error: "올바른 이메일 형식이 아닙니다." },
      { status: 400 }
    );
  }

  // Validate password strength (minimum 6 characters)
  if (password && password.length < 6) {
    return NextResponse.json(
      { error: "비밀번호는 최소 6자 이상이어야 합니다." },
      { status: 400 }
    );
  }

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });

  if (existingUser) {
    await logWarning('회원가입 실패 - 중복 이메일', { email });
    return NextResponse.json(
      { error: "이미 등록된 이메일입니다." },
      { status: 409 }
    );
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user with default USER role
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      role: "USER",
      isVerified: false,
      // 이메일 인증을 끈 동안 가입한 회원은 인증된 것으로 본다 (나중에 켜도 잠기지 않게)
      ...(emailVerificationEnabled() ? {} : { emailVerifiedAt: new Date() }),
    },
  });

  // 보안 감사 로그
  await logInfo('회원가입 성공', {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role
  });

  // 이메일 인증을 켠 경우에만 인증 메일 발송 (lib/email-verification.ts)
  if (!emailVerificationEnabled()) {
    return NextResponse.json(
      {
        message: "회원가입이 완료되었습니다. 로그인 후 바로 이용할 수 있습니다.",
        verificationRequired: false,
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
      },
      { status: 201 }
    );
  }
  const mail = await issueAndSendVerification(user, siteOrigin(request.url));

  return NextResponse.json(
    {
      message: mail.sent || mail.devLink
        ? "회원가입이 완료되었습니다. 메일함에서 인증 메일의 링크를 눌러 주세요."
        : "회원가입이 완료되었습니다. 인증 메일을 보내지 못했어요. 로그인 화면에서 인증 메일을 다시 받아 주세요.",
      verificationRequired: true,
      verificationSent: mail.sent,
      ...(mail.devLink ? { devLink: mail.devLink } : {}),
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    },
    { status: 201 }
  );
});
