"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProfileSection } from "./components/ProfileSection";
import { ApplicationsList } from "./components/ApplicationsList";
import { CalendarSection } from "./components/CalendarSection";
import { CompanyStatus } from "./components/CompanyStatus";
import { CompanyRequest } from "./components/CompanyRequest";
import { MyCompany } from "./components/MyCompany";
import { ROLE_LABELS, type UserRole } from "@/lib/permissions";

interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  company?: string;
  position?: string;
  isVerified: boolean;
  createdAt: string;
  lastLoginAt?: string;
  loginCount: number;
}

type Tab = "profile" | "myCompany" | "applications" | "company" | "calendar" | "companyStatus";

export default function MyPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [isLoading, setIsLoading] = useState(true);

  // 상단 메뉴가 서버에서 회원 정보를 새로 받아 오면(등급 승격 등) 화면도 갱신
  useEffect(() => {
    const onRefresh = () => {
      try {
        const raw = localStorage.getItem("user");
        if (raw) setUser(JSON.parse(raw));
      } catch {
        // 무시
      }
    };
    window.addEventListener("sb:user-refreshed", onRefresh);
    return () => window.removeEventListener("sb:user-refreshed", onRefresh);
  }, []);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      router.replace("/login?next=/mypage");
      return;
    }
    try {
      setUser(JSON.parse(userStr));
    } catch {
      router.replace("/login?next=/mypage");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // 서버 응답과 관계없이 이 기기의 로그인 정보는 지운다
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  if (isLoading || !user) {
    return (
      <div className="sb-page">
        <p className="sb-muted">불러오는 중…</p>
      </div>
    );
  }

  const isMember = user.role === "RESIDENT_COMPANY" || user.role === "GRADUATED_COMPANY" || user.role === "ADMIN";
  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: "profile", label: "프로필 정보", show: true },
    { key: "myCompany", label: "우리 기업", show: user.role === "RESIDENT_COMPANY" || user.role === "GRADUATED_COMPANY" },
    { key: "applications", label: "프로그램 신청 내역", show: true },
    { key: "company", label: user.role === "RESIDENT_COMPANY" ? "졸업 신청" : "기업 회원 신청", show: user.role === "USER" || user.role === "RESIDENT_COMPANY" },
    { key: "calendar", label: "센터 일정", show: isMember },
    { key: "companyStatus", label: "입주·졸업기업 현황", show: user.role === "ADMIN" },
  ];

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">회원 서비스</p>
        <h1>마이페이지</h1>
        <p className="sb-lede">{user.name}님의 정보와 신청·참여 내역을 확인할 수 있어요.</p>
      </header>

      <article className="sb-article">
        <div>
          <nav className="sb-filter" aria-label="마이페이지 메뉴">
            {tabs
              .filter((t) => t.show)
              .map((t) => (
                <a
                  key={t.key}
                  href={`#${t.key}`}
                  aria-current={activeTab === t.key ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(t.key);
                  }}
                >
                  {t.label}
                </a>
              ))}
          </nav>

          <section className="sb-card" aria-live="polite">
            {activeTab === "profile" && <ProfileSection user={user} />}
            {activeTab === "applications" && <ApplicationsList userId={user.id} />}
            {activeTab === "company" && <CompanyRequest role={user.role} />}
            {activeTab === "myCompany" && <MyCompany />}
            {activeTab === "calendar" && (
              <div>
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-ink">입주기업 전용 캘린더</h3>
                  <p className="mt-2 text-sm text-muted">
                    센터의 프로그램 일정을 확인하고 참여 여부를 알려 주세요
                    {user.role === "ADMIN" && " · 관리자는 일정을 만들고 지울 수 있어요"}
                  </p>
                </div>
                <CalendarSection userId={user.id} userRole={user.role} />
              </div>
            )}
            {activeTab === "companyStatus" && (
              <div>
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-ink">입주·졸업기업 현황 관리</h3>
                  <p className="mt-2 text-sm text-muted">입주·졸업기업의 센터 일정 참여 누적 현황을 확인할 수 있어요</p>
                </div>
                <CompanyStatus />
              </div>
            )}
          </section>
        </div>

        <aside className="sb-side" aria-label="내 정보 요약">
          <div className="sb-panel">
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span
                aria-hidden="true"
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: "var(--accent)",
                  color: "var(--accent-ink)",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700,
                  fontSize: "1.2rem",
                  flex: "none",
                }}
              >
                {user.name.charAt(0)}
              </span>
              <div style={{ minWidth: 0 }}>
                <b style={{ display: "block", fontSize: "1.1rem" }}>{user.name}</b>
                <span className="sb-muted" style={{ fontSize: ".85rem", overflowWrap: "anywhere" }}>
                  {user.email}
                </span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span className="sb-status is-info">{ROLE_LABELS[user.role]}</span>
            </div>
            <dl className="sb-dl">
              {user.company && (
                <>
                  <dt>소속</dt>
                  <dd>
                    {user.company}
                    {user.position && ` · ${user.position}`}
                  </dd>
                </>
              )}
              <dt>가입일</dt>
              <dd>{new Date(user.createdAt).toLocaleDateString("ko-KR")}</dd>
              <dt>로그인</dt>
              <dd>{user.loginCount ?? 0}회</dd>
            </dl>
          </div>
          <div className="sb-panel">
            <h2>바로가기</h2>
            <div style={{ display: "grid", gap: 8 }}>
              <Link className="sb-btn is-block" href="/programs">
                프로그램 신청하러 가기
              </Link>
              {isMember && (
                <Link className="sb-btn is-block" href="/calendar">
                  입주기업 캘린더
                </Link>
              )}
              {isMember && (
                <Link className="sb-btn is-block" href="/news?only=member">
                  회원 전용 소식
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link className="sb-btn is-block" href="/admin">
                  관리자 페이지
                </Link>
              )}
              <button type="button" className="sb-btn is-block" onClick={handleLogout} style={{ color: "var(--danger)" }}>
                로그아웃
              </button>
            </div>
          </div>
        </aside>
      </article>
    </div>
  );
}
