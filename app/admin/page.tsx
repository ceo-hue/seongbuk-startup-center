"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { NoticeManager } from "./components/NoticeManager";
import { CompanyManager } from "./components/CompanyManager";
import { ProgramManager } from "./components/ProgramManager";
import { PartnerManager } from "./components/PartnerManager";
import { UserManager } from "./components/UserManager";

type Tab = "notices" | "companies" | "programs" | "partners" | "users";

const TABS: { id: Tab; label: string }[] = [
  { id: "notices", label: "공지사항" },
  { id: "companies", label: "입주기업" },
  { id: "programs", label: "프로그램" },
  { id: "partners", label: "협력기관" },
  { id: "users", label: "회원" },
];

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("notices");
  const [state, setState] = useState<"loading" | "denied" | "ok">("loading");

  useEffect(() => {
    // 화면 표시용 확인 (실제 권한 검사는 API에서 쿠키로 다시 한다)
    const raw = localStorage.getItem("user");
    if (!raw) {
      router.replace("/login?next=/admin");
      return;
    }
    try {
      setState(JSON.parse(raw).role === "ADMIN" ? "ok" : "denied");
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
        <p className="sb-lede">공지사항, 입주기업, 프로그램, 협력기관, 회원 정보를 관리합니다. 바꾼 내용은 공개 화면에 바로 반영돼요.</p>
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
            {tab.label} 관리
          </a>
        ))}
      </nav>

      <section className="sb-card" aria-label={`${current.label} 관리`}>
        {activeTab === "notices" && <NoticeManager />}
        {activeTab === "companies" && <CompanyManager />}
        {activeTab === "programs" && <ProgramManager />}
        {activeTab === "partners" && <PartnerManager />}
        {activeTab === "users" && <UserManager />}
      </section>
    </div>
  );
}
