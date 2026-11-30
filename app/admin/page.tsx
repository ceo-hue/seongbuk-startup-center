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
import { StatsDashboard } from "./components/StatsDashboard";
import { AuditLogViewer } from "./components/AuditLogViewer";
import { CalendarSection } from "@/app/mypage/components/CalendarSection";

type Tab = "stats" | "applications" | "roles" | "users" | "programs" | "calendar" | "notices" | "companies" | "partners" | "logs";

// 탭 이름 뒤에 " 관리"를 붙이지 않는 탭
const PLAIN = new Set<Tab>(["stats", "roles", "logs", "calendar"]);
const TABS: { id: Tab; label: string }[] = [
  { id: "stats", label: "현황·누계" },
  { id: "applications", label: "신청" },
  { id: "roles", label: "기업 회원 승인" },
  { id: "users", label: "회원" },
  { id: "programs", label: "프로그램" },
  { id: "calendar", label: "센터 일정" },
  { id: "notices", label: "센터 소식" },
  { id: "companies", label: "입주기업" },
  { id: "partners", label: "협력기관" },
  { id: "logs", label: "작업 기록" },
];
const isTab = (v: string): v is Tab => TABS.some((t) => t.id === v);

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTabState] = useState<Tab>("stats");
  const [myId, setMyId] = useState<number | null>(null);
  // 주소의 #탭 이름으로 바로 열고, 탭을 바꾸면 주소도 바꾼다 (새로고침해도 같은 탭)
  const setActiveTab = useCallback((tab: Tab) => {
    setActiveTabState(tab);
    if (typeof window !== "undefined") history.replaceState(null, "", `#${tab}`);
  }, []);
  useEffect(() => {
    const fromHash = window.location.hash.slice(1);
    if (isTab(fromHash)) setActiveTabState(fromHash);
  }, []);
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
      const parsed = JSON.parse(raw);
      const ok = parsed.role === "ADMIN";
      setMyId(typeof parsed.id === "number" ? parsed.id : null);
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
        <p className="sb-lede">신청과 기업 회원 승인을 처리하고, 기업별·프로그램별 누계를 확인하세요. 프로그램·센터 일정·소식·입주기업·협력기관을 고치면 공개 화면에 바로 반영돼요.</p>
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
            {PLAIN.has(tab.id) ? tab.label : `${tab.label} 관리`}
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
        {activeTab === "stats" && <StatsDashboard />}
        {activeTab === "applications" && <ApplicationManager onCountsChange={onPending} />}
        {activeTab === "calendar" && myId !== null && (
          <div className="sb-admin-stack">
            <div>
              <h2 style={{ font: "900 1.4rem var(--f-display)", letterSpacing: "-.03em" }}>센터 일정</h2>
              <p className="sb-muted" style={{ fontSize: ".9rem", marginTop: 4 }}>
                입주·졸업기업 회원에게 보이는 센터 일정이에요. 프로그램에서 &quot;센터 일정에도 올리기&quot;를 켜면 여기에 자동으로 생기고, 프로그램을 고치면 같이 바뀌어요.
              </p>
            </div>
            <CalendarSection userId={myId} userRole="ADMIN" />
          </div>
        )}
        {activeTab === "logs" && <AuditLogViewer />}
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
