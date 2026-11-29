/**
 * Upload API — Supabase Storage 직접 업로드용 주소 발급 (관리자 전용)
 *
 * 1) 브라우저가 { type, fileName, size } 를 보내면 검사 후 "한 번만 쓰는 업로드 주소"를 돌려준다.
 * 2) 브라우저가 그 주소로 파일을 직접 올린다 (Vercel 서버를 거치지 않아 4.5MB 요청 제한이 없음).
 * 3) 응답의 url 을 공지·기업 데이터에 저장한다.
 *
 * 문서 파일은 url 끝에 ?download=원래파일명 을 붙여, 내려받을 때 한글 원래 이름으로 저장되게 한다.
 */

import { requireAdmin, currentUser } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { logInfo, logWarning } from "@/lib/core/error/error-logger";
import { prisma } from "@/lib/prisma";
import { MAX_UPLOAD_BYTES, UPLOAD_BUCKET, UPLOAD_FOLDERS, UPLOAD_TYPES, extOf, isImageExt, storageAdmin } from "@/lib/storage";

export const POST = withErrorHandler(async (request: NextRequest) => {
  const body = await request.json().catch(() => ({}));
  const type = String(body.type ?? "");
  const fileName = String(body.fileName ?? "").slice(0, 200);
  const size = Number(body.size ?? 0);

  // 관리자는 모두, 기업 회원은 "우리 기업" 카드의 이미지(로고·사진)만 올릴 수 있다
  const denied = await requireAdmin(request);
  if (denied) {
    const session = currentUser(request);
    const me = session
      ? await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true, companyId: true } })
      : null;
    const isCompanyMember = !!me?.companyId && (me.role === "RESIDENT_COMPANY" || me.role === "GRADUATED_COMPANY");
    if (!isCompanyMember || type !== "companies" || !isImageExt(extOf(fileName))) return denied;
  }
  const user = currentUser(request);

  if (!(UPLOAD_FOLDERS as readonly string[]).includes(type)) {
    return NextResponse.json({ error: "올바른 업로드 종류가 아닙니다." }, { status: 400 });
  }
  if (!fileName) {
    return NextResponse.json({ error: "파일이 선택되지 않았습니다." }, { status: 400 });
  }
  if (!Number.isFinite(size) || size <= 0 || size > MAX_UPLOAD_BYTES) {
    await logWarning("파일 업로드 거부 - 크기", { fileName, size, userId: user?.userId });
    return NextResponse.json({ error: "파일 크기는 10MB를 넘을 수 없습니다." }, { status: 400 });
  }
  const ext = extOf(fileName);
  if (!(ext in UPLOAD_TYPES)) {
    await logWarning("파일 업로드 거부 - 형식", { fileName, ext, userId: user?.userId });
    return NextResponse.json(
      { error: "지원하지 않는 파일 형식입니다. (이미지: jpg·png·gif·webp / 문서: pdf·doc·docx·xls·xlsx·hwp·hwpx)" },
      { status: 400 }
    );
  }

  // 저장 경로: 종류/시각-무작위.확장자 (한글 파일명은 저장 경로에 쓸 수 없어 원래 이름은 url 꼬리표로 보관)
  const path = `${type}/${Date.now()}-${randomBytes(8).toString("hex")}${ext}`;
  const storage = storageAdmin().storage.from(UPLOAD_BUCKET);
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error || !data) {
    await logWarning("파일 업로드 주소 발급 실패", { path, error: error?.message });
    return NextResponse.json({ error: "업로드를 준비하지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 502 });
  }

  const publicUrl = storage.getPublicUrl(path).data.publicUrl;
  const url = isImageExt(ext) ? publicUrl : `${publicUrl}?download=${encodeURIComponent(fileName)}`;

  await logInfo("파일 업로드 주소 발급", { fileName, size, type, path, userId: user?.userId });

  return NextResponse.json({
    success: true,
    uploadUrl: data.signedUrl,
    path,
    url,
    fileName,
    size,
  });
});
