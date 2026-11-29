// 이메일 인증 — 가입하면 인증 링크를 메일로 보내고, 링크를 눌러야 로그인할 수 있다.
// 토큰 원문은 메일에만 있고 DB에는 SHA-256 해시만 저장한다. 링크는 24시간 유효.
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendMail, type MailResult } from "@/lib/mailer";

export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
export const RESEND_GAP_MS = 60 * 1000;

const CENTER = "성북구 중장년 기술창업센터";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** 인증 링크의 기준 주소: 운영은 NEXT_PUBLIC_SITE_URL, 없으면 요청이 들어온 주소 */
export function siteOrigin(requestUrl: string) {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NODE_ENV === "production" && env) return env.replace(/\/$/, "");
  return new URL(requestUrl).origin;
}

/** 새 토큰을 만들어 저장하고 인증 메일을 보낸다 */
export async function issueAndSendVerification(user: { id: number; email: string; name: string }, origin: string): Promise<MailResult> {
  const token = randomBytes(32).toString("base64url");
  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifyToken: hashToken(token), emailVerifySentAt: new Date() },
  });

  const link = `${origin}/verify-email?token=${encodeURIComponent(token)}`;
  const subject = `[${CENTER}] 이메일 인증을 완료해 주세요`;
  const text = [
    `${user.name}님, ${CENTER}에 가입해 주셔서 감사합니다.`,
    "",
    "아래 링크를 누르면 이메일 인증이 끝나고 로그인할 수 있어요.",
    link,
    "",
    "이 링크는 24시간 동안만 쓸 수 있어요.",
    "직접 가입하신 적이 없다면 이 메일은 무시하셔도 됩니다.",
  ].join("\n");
  const html = `<!doctype html><html lang="ko"><body style="margin:0;background:#F5F5FA;font-family:'Noto Sans KR',Apple SD Gothic Neo,Malgun Gothic,sans-serif;color:#15172E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:16px;padding:32px">
<tr><td style="font-size:14px;color:#565866">${CENTER}</td></tr>
<tr><td style="padding-top:8px;font-size:24px;font-weight:800">이메일 인증을 완료해 주세요</td></tr>
<tr><td style="padding-top:16px;font-size:17px;line-height:1.7">${escapeHtml(user.name)}님, 가입해 주셔서 감사합니다.<br>아래 버튼을 누르면 인증이 끝나고 바로 로그인할 수 있어요.</td></tr>
<tr><td style="padding:28px 0"><a href="${link}" style="display:inline-block;background:#0A0B14;color:#fff;text-decoration:none;font-size:18px;font-weight:700;padding:16px 28px;border-radius:999px">이메일 인증하기</a></td></tr>
<tr><td style="font-size:14px;line-height:1.7;color:#565866">버튼이 눌리지 않으면 아래 주소를 복사해 인터넷 주소창에 붙여 넣으세요.<br><span style="word-break:break-all;color:#2D3192">${link}</span></td></tr>
<tr><td style="padding-top:20px;font-size:14px;color:#565866">이 링크는 24시간 동안만 쓸 수 있어요. 직접 가입하신 적이 없다면 이 메일은 무시하셔도 됩니다.</td></tr>
</table></td></tr></table></body></html>`;

  return sendMail({ to: user.email, subject, text, html, devLink: link });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * 이메일 인증 사용 여부 — 지금은 꺼 둠(가입 즉시 이용). 나중에 메일 발송 계정이 준비되면
 * 환경 변수 EMAIL_VERIFICATION="on" 과 SMTP_* 값만 넣으면 다시 켜진다.
 */
export function emailVerificationEnabled() {
  return process.env.EMAIL_VERIFICATION === "on";
}
