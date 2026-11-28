"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/app/components/site/AuthShell";

// ?next=/programs/3 (화면에서 보냄) 또는 ?redirect=/admin (middleware가 보냄)
// 사이트 안쪽 주소만 허용 (외부 주소로 보내지 않음)
function safeNext(): string | null {
  const q = new URLSearchParams(window.location.search);
  const next = q.get("next") ?? q.get("redirect");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "로그인하지 못했어요. 이메일과 비밀번호를 확인해 주세요.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("storage"));

      const next = safeNext();
      router.push(next ?? (data.user.role === "ADMIN" ? "/admin" : "/"));
      router.refresh();
    } catch {
      setError("로그인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      kicker="회원 서비스"
      title="로그인"
      lede="로그인하면 프로그램 신청과 신청 결과 확인을 할 수 있어요. 입주·졸업기업 회원은 회원 전용 소식과 캘린더도 볼 수 있어요."
      points={["프로그램 신청 · 결과 확인", "회원 전용 소식 보기", "입주기업 캘린더 (입주·졸업기업)"]}
    >
      <form onSubmit={handleSubmit} className="sb-form">
        <div className="sb-field">
          <label htmlFor="login-email">이메일</label>
          <input
            id="login-email"
            type="email"
            className="sb-input"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="example@email.com"
            autoComplete="email"
            required
            disabled={isLoading}
          />
        </div>
        <div className="sb-field">
          <label htmlFor="login-pw">비밀번호</label>
          <input
            id="login-pw"
            type="password"
            className="sb-input"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            autoComplete="current-password"
            required
            disabled={isLoading}
          />
        </div>

        {error && (
          <p className="sb-alert is-danger" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="sb-btn is-primary is-block" disabled={isLoading}>
          {isLoading ? "로그인 중…" : "로그인"}
        </button>
        <p className="sb-muted" style={{ fontSize: ".92rem", textAlign: "center" }}>
          아직 회원이 아니신가요?{" "}
          <Link href="/register" style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>
            회원가입
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
