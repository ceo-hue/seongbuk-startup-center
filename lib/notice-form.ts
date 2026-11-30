import { AppError, ErrorCode } from "@/lib/core/error/error-types";
import { noticeDay } from "@/lib/notices";
import { activityPeriod } from "@/lib/center-activities";

export function noticeFormFields(body: Record<string, unknown>) {
  const out: {
    date?: string;
    sourceUrl?: string | null;
    recruitmentStartDate?: string | null;
    recruitmentEndDate?: string | null;
    eventStartDate?: string | null;
    eventEndDate?: string | null;
    eventCompleted?: boolean;
  } = {};
  if ("date" in body) {
    const date = typeof body.date === "string" ? noticeDay(body.date) : null;
    if (!date) throw new AppError(ErrorCode.VALIDATION_ERROR, "게시일을 올바르게 입력해 주세요.", 400);
    out.date = date;
  }
  if ("sourceUrl" in body) {
    const value = typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : body.sourceUrl;
    if (value == null || value === "") {
      out.sourceUrl = null;
    } else {
      const url = typeof value === "string" ? URL.parse(value) : null;
      if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password) {
        throw new AppError(ErrorCode.VALIDATION_ERROR, "원문 주소는 http 또는 https로 시작해야 합니다.", 400);
      }
      url.hash = "";
      out.sourceUrl = url.href;
    }
  }
  if ("recruitmentStartDate" in body || "recruitmentEndDate" in body) {
    const { recruitmentStartDate: from, recruitmentEndDate: to } = body;
    const start = typeof from === "string" ? noticeDay(from) : null;
    const end = typeof to === "string" ? noticeDay(to) : null;
    if ((from || to) && (!start || !end || start > end)) {
      throw new AppError(ErrorCode.VALIDATION_ERROR, "접수 시작일과 마감일을 순서에 맞게 입력해 주세요.", 400);
    }
    out.recruitmentStartDate = start;
    out.recruitmentEndDate = end;
  }
  if ("eventStartDate" in body || "eventEndDate" in body) {
    const { eventStartDate: from, eventEndDate: to } = body;
    const start = typeof from === "string" ? noticeDay(from) : null;
    const end = typeof to === "string" ? noticeDay(to) : null;
    if ((from || to) && (!start || (to && !end) || !activityPeriod(start, end))) {
      throw new AppError(ErrorCode.VALIDATION_ERROR, "행사 시작일과 종료일을 순서에 맞게 입력해 주세요.", 400);
    }
    out.eventStartDate = start;
    out.eventEndDate = end;
  }
  if ("eventCompleted" in body) {
    if (typeof body.eventCompleted !== "boolean") {
      throw new AppError(ErrorCode.VALIDATION_ERROR, "행사 종료 여부를 확인해 주세요.", 400);
    }
    out.eventCompleted = body.eventCompleted;
  }
  return out;
}
