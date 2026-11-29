"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/app/components/site/AuthShell";

export default function RegisterPage() {
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  // 가입 완료 후: 인증 메일을 보낸 주소와 발송 여부 (개발 환경에서는 메일 대신 링크)
  const [done, setDone] = useState<{ email: string; required: boolean; sent: boolean; devLink?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const set = (k: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [k]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("비밀번호가 서로 달라요. 다시 확인해 주세요.");
      return;
    }
    if (formData.password.length < 6) {
      setError("비밀번호는 6자 이상으로 정해 주세요.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formData.name, email: formData.email, password: formData.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "회원가입하지 못했어요.");
        return;
      }
      setDone({ email: data.user?.email ?? formData.email, required: Boolean(data.verificationRequired), sent: Boolean(data.verificationSent), devLink: data.devLink });
    } catch {
      setError("회원가입 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      kicker="회원 서비스"
      title="회원가입"
      lede="가입하면 바로 일반 회원으로 프로그램을 신청할 수 있어요. 센터 입주기업·졸업기업이라면 가입 후 마이페이지에서 기업 회원으로 신청해 주세요."
      points={["이름 · 이메일 · 비밀번호만 입력", "가입 즉시 프로그램 신청 가능", "입주·졸업기업은 마이페이지 → 기업 회원 신청"]}
    >
      {done && !done.required ? (
        <div className="sb-form" role="status">
          <p className="sb-alert is-ok">
            <b>회원가입이 끝났어요.</b>
            <br />
            로그인하면 바로 프로그램을 신청할 수 있어요. 입주·졸업기업이라면 로그인 후 마이페이지에서 기업 회원으로 신청해 주세요.
          </p>
          <Link className="sb-btn is-primary is-block" href={`/login?email=${encodeURIComponent(done.email)}`}>
            로그인하러 가기
          </Link>
        </div>
      ) : done ? (
        <div className="sb-form" role="status">
          <p className="sb-alert is-ok">
            <b>회원가입이 끝났어요. 마지막으로 이메일 인증을 해 주세요.</b>
            <br />
            <b>{done.email}</b>(으)로 인증 메일을 보냈어요. 메일의 <b>"이메일 인증하기"</b> 버튼을 누르면 바로 로그인할 수 있어요.
          </p>
          <p className="sb-help">
            메일이 보이지 않으면 스팸함을 확인해 주세요. 링크는 24시간 동안 유효하고, 로그인 화면에서 인증 메일을 다시 받을 수 있어요.
          </p>
          {done.devLink && (
            <p className="sb-alert is-warn">
              개발 환경이라 메일 대신 링크를 보여 드려요: <a href={done.devLink} style={{ textDecoration: "underline" }}>인증 링크 열기</a>
            </p>
          )}
          <Link className="sb-btn is-primary is-block" href={`/login?email=${encodeURIComponent(done.email)}`}>
            로그인 화면으로
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="sb-form">
          <div className="sb-field">
            <label htmlFor="reg-name">이름</label>
            <input id="reg-name" className="sb-input" value={formData.name} onChange={set("name")} placeholder="홍길동" autoComplete="name" required disabled={isLoading} />
          </div>
          <div className="sb-field">
            <label htmlFor="reg-email">이메일</label>
            <input id="reg-email" type="email" className="sb-input" value={formData.email} onChange={set("email")} placeholder="example@email.com" autoComplete="email" required disabled={isLoading} />
          </div>
          <div className="sb-field">
            <label htmlFor="reg-pw">비밀번호</label>
            <input id="reg-pw" type="password" className="sb-input" value={formData.password} onChange={set("password")} autoComplete="new-password" aria-describedby="reg-pw-help" required disabled={isLoading} />
            <span id="reg-pw-help" className="sb-help">
              6자 이상
            </span>
          </div>
          <div className="sb-field">
            <label htmlFor="reg-pw2">비밀번호 확인</label>
            <input id="reg-pw2" type="password" className="sb-input" value={formData.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" required disabled={isLoading} />
          </div>

          {error && (
            <p className="sb-alert is-danger" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="sb-btn is-primary is-block" disabled={isLoading}>
            {isLoading ? "가입하는 중…" : "회원가입"}
          </button>
          <p className="sb-muted" style={{ fontSize: ".92rem", textAlign: "center" }}>
            이미 회원이신가요?{" "}
            <Link href="/login" style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>
              로그인
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
