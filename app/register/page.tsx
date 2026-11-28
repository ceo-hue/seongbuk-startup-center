"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/app/components/site/AuthShell";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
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
      setSuccess(true);
      setTimeout(() => router.push("/login"), 2500);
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
      lede="회원가입 후 관리자 승인이 필요해요. 입주·졸업기업 회원 등급은 관리자가 확인한 뒤 정해 드려요."
      points={["이름 · 이메일 · 비밀번호만 입력", "가입 후 관리자 승인", "입주·졸업기업은 정회원 등급으로 변경"]}
    >
      {success ? (
        <div className="sb-form" role="status">
          <p className="sb-alert is-ok">
            <b>가입 신청이 끝났어요.</b>
            <br />
            관리자 승인이 필요해요. 잠시 뒤 로그인 화면으로 이동해요.
          </p>
          <Link className="sb-btn is-primary is-block" href="/login">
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
