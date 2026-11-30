/**
 * 프로그램 신청 한 건
 * PATCH : 관리자 — 상태 변경 (검토 중 → 승인/반려/취소, 승인 → 참석/수료/불참 …). 정원 확인 포함.
 * DELETE: 신청 취소. 기록은 지우지 않고 "취소"로 남긴다.
 *         신청자 본인은 검토 중·승인 상태에서, 관리자는 참석 결과를 매기기 전까지 취소할 수 있다.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, sessionUser } from "@/lib/guards";
import { logError } from "@/lib/core/error/error-logger";
import { isApplicationStatus } from "@/lib/application-status";
import { cancelOwnApplication, changeApplicationStatus } from "@/lib/applications";

const toId = (raw: string) => {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const admin = (await sessionUser(request))!;

    const id = toId((await params).id);
    if (!id) return NextResponse.json({ error: "올바른 ID 형식이 아닙니다" }, { status: 400 });

    const body = await request.json().catch(() => ({}));
    if (!isApplicationStatus(body.status)) {
      return NextResponse.json({ error: "상태 값이 올바르지 않습니다." }, { status: 400 });
    }
    const reviewNote = typeof body.reviewNote === "string" ? body.reviewNote.trim().slice(0, 500) || null : undefined;

    const r = await changeApplicationStatus(id, body.status, admin, reviewNote);
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json(r.application);
  } catch (error) {
    await logError(error, { route: "/api/applications/[id]", method: "PATCH" });
    return NextResponse.json({ error: "신청 상태 업데이트에 실패했습니다." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await sessionUser(request);
    if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

    const id = toId((await params).id);
    if (!id) return NextResponse.json({ error: "올바른 ID 형식이 아닙니다" }, { status: 400 });

    const isAdmin = (await requireAdmin(request)) === null;
    const r = isAdmin
      ? await changeApplicationStatus(id, "CANCELED", user)
      : await cancelOwnApplication(id, user);
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ message: "신청을 취소했어요.", application: r.application });
  } catch (error) {
    await logError(error, { route: "/api/applications/[id]", method: "DELETE" });
    return NextResponse.json({ error: "신청을 취소하지 못했습니다." }, { status: 500 });
  }
}
