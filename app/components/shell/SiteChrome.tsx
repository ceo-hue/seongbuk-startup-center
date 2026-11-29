"use client";

// 모든 화면에 공통으로 들어가는 틀: 떠 있는 상단 메뉴, 회원 메뉴, 화면 설정, 모바일 전체 메뉴·하단 탭 바.
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icons";
import { Logo } from "./Logo";
import { SettingsPopover } from "./SettingsPopover";
import { EXTRA_NAV, MAIN_NAV, isCurrent } from "./nav-items";
import { applySettings, DEFAULT_SETTINGS, readSettings, SiteSettings, writeSettings } from "./settings";

interface StoredUser {
  name: string;
  role: string;
}

const ROLE_LABEL: Record<string, string> = {
  USER: "일반 회원",
  RESIDENT_COMPANY: "입주기업",
  GRADUATED_COMPANY: "졸업기업",
  ADMIN: "관리자",
};

const MEMBER_PATHS = ["/mypage", "/login", "/register", "/calendar"];

function readUser(): StoredUser | null {
  try {
    const token = localStorage.getItem("token");
    const raw = localStorage.getItem("user");
    if (!token || !raw) return null;
    const u = JSON.parse(raw);
    return u && typeof u.name === "string" ? { name: u.name, role: String(u.role ?? "USER") } : null;
  } catch {
    return null;
  }
}

type Panel = "none" | "settings" | "sheet" | "user";

export function SiteChrome() {
  const pathname = usePathname() ?? "/";
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [panel, setPanel] = useState<Panel>("none");
  const chromeRef = useRef<HTMLDivElement>(null);

  // 저장된 설정과 로그인 상태 불러오기 (첫 그리기 전 적용은 layout의 부팅 스크립트가 맡는다)
  useEffect(() => {
    setSettings(readSettings());
  }, []);

  useEffect(() => {
    setUser(readUser());
    setPanel("none");
  }, [pathname]);

  // 처음 열 때 한 번 서버에서 최신 회원 정보로 새로고침 (관리자가 등급을 바꿨으면 바로 반영)
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (data?.user) {
          localStorage.setItem("token", data.token);
          localStorage.setItem("user", JSON.stringify(data.user));
          setUser(readUser());
          window.dispatchEvent(new Event("sb:user-refreshed"));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onStorage = () => setUser(readUser());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // 바깥 클릭·Esc로 열린 패널 닫기
  useEffect(() => {
    if (panel === "none") return;
    const onDown = (e: MouseEvent) => {
      if (chromeRef.current && !chromeRef.current.contains(e.target as Node)) setPanel("none");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanel("none");
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [panel]);

  const changeSettings = useCallback((next: SiteSettings) => {
    setSettings(next);
    applySettings(next);
    writeSettings(next);
  }, []);

  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? "none" : p));

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // 서버 응답과 관계없이 이 기기의 로그인 정보는 지운다.
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  const isMember = user && (user.role === "RESIDENT_COMPANY" || user.role === "GRADUATED_COMPANY" || user.role === "ADMIN");
  const myHref = user ? "/mypage" : "/login";

  return (
    <div ref={chromeRef}>
      <a className="sb-skip" href="#main">
        본문으로 건너뛰기
      </a>

      <header className="sb-nav" aria-label="사이트 메뉴">
        <Link className="sb-logo" href="/" aria-label="성북구 중장년 기술창업센터 홈">
          <Logo />
        </Link>

        {/* 데스크톱 */}
        <span className="sb-sep sb-nav-desktop" aria-hidden="true" />
        <nav className="sb-nav-desktop" style={{ display: "flex", gap: 2 }} aria-label="주요 메뉴">
          {MAIN_NAV.map((item) => (
            <Link key={item.label} className="sb-tab" href={item.href} aria-current={isCurrent(pathname, item.path) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <span className="sb-sep sb-nav-desktop" aria-hidden="true" />
        <div className="sb-nav-desktop" style={{ display: "flex", gap: 2, alignItems: "center" }}>
          {user ? (
            <div className="sb-usermenu">
              <button
                type="button"
                className="sb-tab"
                aria-haspopup="menu"
                aria-expanded={panel === "user"}
                onClick={() => toggle("user")}
              >
                <Icon name="user" />
                <span>{user.name}님</span>
              </button>
              {panel === "user" && (
                <div className="sb-dropdown" role="menu">
                  <div className="sb-dropdown-head">
                    <b>{user.name}</b>
                    <span>{ROLE_LABEL[user.role] ?? "회원"}</span>
                  </div>
                  <Link role="menuitem" href="/mypage">
                    마이페이지
                  </Link>
                  {isMember && (
                    <Link role="menuitem" href="/calendar">
                      입주기업 캘린더
                    </Link>
                  )}
                  {user.role === "ADMIN" && (
                    <Link role="menuitem" href="/admin">
                      관리자 페이지
                    </Link>
                  )}
                  <button role="menuitem" type="button" onClick={logout}>
                    로그아웃
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link className="sb-tab is-cta" href="/login" aria-current={pathname === "/login" ? "page" : undefined}>
              로그인
            </Link>
          )}
          <button
            type="button"
            className="sb-tab is-icon"
            aria-label="화면 설정 열기"
            aria-haspopup="dialog"
            aria-expanded={panel === "settings"}
            aria-controls="sb-settings"
            onClick={() => toggle("settings")}
          >
            <Icon name="settings" />
          </button>
        </div>

        {/* 모바일 */}
        <div className="sb-nav-mobile">
          <button
            type="button"
            className="sb-tab is-icon"
            aria-label="화면 설정 열기"
            aria-haspopup="dialog"
            aria-expanded={panel === "settings"}
            aria-controls="sb-settings"
            onClick={() => toggle("settings")}
          >
            <Icon name="settings" />
          </button>
          <button
            type="button"
            className="sb-tab is-icon"
            aria-label={panel === "sheet" ? "전체 메뉴 닫기" : "전체 메뉴 열기"}
            aria-expanded={panel === "sheet"}
            aria-controls="sb-sheet"
            onClick={() => toggle("sheet")}
          >
            <Icon name={panel === "sheet" ? "close" : "menu"} />
          </button>
        </div>
      </header>

      {panel === "settings" && (
        <SettingsPopover id="sb-settings" settings={settings} onChange={changeSettings} onClose={() => setPanel("none")} />
      )}

      {panel === "sheet" && (
        <nav className="sb-sheet" id="sb-sheet" aria-label="전체 메뉴">
          {[...MAIN_NAV, ...EXTRA_NAV].map((item) => (
            <Link key={item.label} href={item.href} onClick={() => setPanel("none")}>
              {item.label}
              <Icon name="chevron" />
            </Link>
          ))}
          {user?.role === "ADMIN" && (
            <Link href="/admin">
              관리자 페이지
              <Icon name="chevron" />
            </Link>
          )}
          {user && (
            <Link
              href="/"
              onClick={(e) => {
                e.preventDefault();
                logout();
              }}
            >
              로그아웃
              <Icon name="chevron" />
            </Link>
          )}
        </nav>
      )}

      <nav className="sb-tabbar" aria-label="하단 메뉴">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
          <Icon name="home" />홈
        </Link>
        <Link href={MAIN_NAV[1].href} aria-current={isCurrent(pathname, MAIN_NAV[1].path) ? "page" : undefined}>
          <Icon name="book" />
          프로그램
        </Link>
        <Link href={MAIN_NAV[3].href} aria-current={isCurrent(pathname, MAIN_NAV[3].path) ? "page" : undefined}>
          <Icon name="news" />
          소식
        </Link>
        <Link href={myHref} aria-current={MEMBER_PATHS.some((p) => isCurrent(pathname, p)) ? "page" : undefined}>
          <Icon name="user" />
          {user ? "마이" : "로그인"}
        </Link>
      </nav>
    </div>
  );
}
