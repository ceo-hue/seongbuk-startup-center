// 메일 보내기 (SMTP) — Gmail·네이버·Brevo 등 어떤 메일 서비스든 SMTP 설정만 바꾸면 된다.
// 필요한 환경 변수: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM (보내는 사람 표시), MAIL_REPLY_TO (선택: 답장 받을 주소)
// 설정이 없을 때: 개발 환경에서는 메일 대신 서버 로그에 링크를 찍고, 운영 환경에서는 실패로 알린다.
import nodemailer from "nodemailer";

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;
function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transport;
}

export interface MailResult {
  sent: boolean;
  /** 개발 환경에서 SMTP 설정이 없을 때만: 로그로 대신 남긴 링크 */
  devLink?: string;
  error?: string;
}

export async function sendMail(opts: { to: string; subject: string; text: string; html: string; devLink?: string }): Promise<MailResult> {
  if (!mailConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[메일 미설정 — 개발용 출력] 받는 사람: ${opts.to} / 제목: ${opts.subject}\n${opts.devLink ?? opts.text}`);
      return { sent: false, devLink: opts.devLink };
    }
    return { sent: false, error: "메일 발송 설정(SMTP)이 없습니다." };
  }
  try {
    await getTransport().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      // 회원이 답장하면 센터 대표 메일로 가게 (보내는 계정과 다를 때)
      ...(process.env.MAIL_REPLY_TO ? { replyTo: process.env.MAIL_REPLY_TO } : {}),
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });
    return { sent: true };
  } catch (e) {
    console.error("[메일 발송 실패]", e instanceof Error ? e.message : e);
    return { sent: false, error: "메일을 보내지 못했습니다." };
  }
}
