"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { NoticeManager } from "./components/NoticeManager";
import { CompanyManager } from "./components/CompanyManager";
import { ProgramManager } from "./components/ProgramManager";
import { PartnerManager } from "./components/PartnerManager";
import { UserManager } from "./components/UserManager";
import { ApplicationManager } from "./components/ApplicationManager";
import { RoleRequestManager } from "./components/RoleRequestManager";

type Tab = "applications" | "roles" | "notices" | "companies" | "programs" | "partners" | "users";

const TABS: { id: Tab; label: string }[] = [
  { id: "applications", label: "신청" },
  { id: "roles", label: "기업 회원 승인" },
  { id: "notices", label: "센터 소식" },
  { id: "companies", label: "입주기업" },
  { id: "programs", label: "프로그램" },
  { id: "partners", label: "협력기관" },
  { id: "users", label: "회원" },
];

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("applications");
  const [pending, setPending] = useState<number | null>(null);
  const onPending = useCallback((n: number) => setPending(n), []);
  const [rolePending, setRolePending] = useState<number | null>(null);
  const onRolePending = useCallback((n: number) => setRolePending(n), []);
  const [state, setState] = useState<"loading" | "denied" | "ok">("loading");

  useEffect(() => {
    // 화면 표시용 확인 (실제 권한 검사는 API에서 쿠키로 다시 한다)
    const raw = localStorage.getItem("user");
    if (!raw) {
      router.replace("/login?next=/admin");
      return;
    }
    try {
      const ok = JSON.parse(raw).role === "ADMIN";
      setState(ok ? "ok" : "denied");
      // 탭에 "검토 중" 신청 수 표시
      if (ok) {
        fetch("/api/applications", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : []))
          .then((list) => Array.isArray(list) && setPending(list.filter((a: { status: string }) => a.status === "PENDING").length))
          .catch(() => {});
        fetch("/api/role-requests", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : []))
          .then((list) => Array.isArray(list) && setRolePending(list.filter((a: { status: string }) => a.status === "PENDING").length))
          .catch(() => {});
      }
    } catch {
      router.replace("/login?next=/admin");
    }
  }, [router]);

  if (state === "loading") {
    return (
      <div className="sb-page">
        <p className="sb-muted">불러오는 중…</p>
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="sb-page">
        <div className="sb-empty">
          <b>관리자만 들어올 수 있는 화면이에요</b>
          <p>관리자 계정으로 다시 로그인해 주세요.</p>
        </div>
      </div>
    );
  }

  const current = TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="sb-page" style={{ maxWidth: 1280 }}>
      <header className="sb-pagehead">
        <p className="sb-date">관리자</p>
        <h1>콘텐츠 관리</h1>
        <p className="sb-lede">프로그램 신청, 기업 회원 승인, 공지사항, 입주기업, 프로그램, 협력기관, 회원 정보를 관리합니다. 바꾼 내용은 공개 화면에 바로 반영돼요.</p>
      </header>

      <nav className="sb-filter" aria-label="관리 메뉴">
        {TABS.map((tab) => (
          <a
            key={tab.id}
            href={`#${tab.id}`}
            aria-current={activeTab === tab.id ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setActiveTab(tab.id);
            }}
          >
            {tab.id === "roles" ? tab.label : `${tab.label} 관리`}
            {tab.id === "roles" && rolePending ? (
              <span className="sb-status is-warn" style={{ marginLeft: 8, padding: "1px 7px" }} aria-label={`검토 중 ${rolePending}건`}>
                {rolePending}
              </span>
            ) : null}
            {tab.id === "applications" && pending ? (
              <span className="sb-status is-warn" style={{ marginLeft: 8, padding: "1px 7px" }} aria-label={`검토 중 ${pending}건`}>
                {pending}
              </span>
            ) : null}
          </a>
        ))}
      </nav>

      <section className="sb-card" aria-label={`${current.label} 관리`}>
        {activeTab === "applications" && <ApplicationManager onCountsChange={onPending} />}
        {activeTab === "roles" && <RoleRequestManager onCountsChange={onRolePending} />}
        {activeTab === "notices" && <NoticeManager />}
        {activeTab === "companies" && <CompanyManager />}
        {activeTab === "programs" && <ProgramManager />}
        {activeTab === "partners" && <PartnerManager />}
        {activeTab === "users" && <UserManager />}
      </section>
    </div>
  );
}
