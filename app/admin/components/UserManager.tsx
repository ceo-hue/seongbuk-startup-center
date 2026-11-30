"use client";

import { useState, useEffect, useMemo } from "react";
import { downloadCsv, stamp } from "@/lib/csv";
import { APPLICATION_STATUS, isApplicationStatus } from "@/lib/application-status";

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  canGrantAdmin: boolean;
  company: string | null;
  companyId: number | null;
  phone: string | null;
  position: string | null;
  lastLoginAt: string | null;
  loginCount: number;
  _count?: { applications: number };
  isVerified: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const roleLabels: Record<string, string> = {
  USER: "일반 회원",
  RESIDENT_COMPANY: "정회원 (입주기업)",
  GRADUATED_COMPANY: "정회원 (졸업기업)",
  ADMIN: "관리자",
};

interface CompanyCard {
  id: number;
  name: string;
  kind: string;
  published: boolean;
}

const COMPANY_ROLES = ["RESIDENT_COMPANY", "GRADUATED_COMPANY"];
const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();

const roleColors: Record<string, string> = {
  USER: "bg-ink-tint text-muted",
  RESIDENT_COMPANY: "bg-ok-bg text-ok",
  GRADUATED_COMPANY: "bg-accent-tint text-accent",
  ADMIN: "bg-accent-tint text-info",
};

export function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [myId, setMyId] = useState<number | null>(null);
  // 기업 회원으로 바꿀 때: 공개 화면의 기업 카드 연결 (기업 회원 승인과 같은 선택지)
  const [companies, setCompanies] = useState<CompanyCard[]>([]);
  const [cardChoice, setCardChoice] = useState("create");
  const [newCompanyName, setNewCompanyName] = useState("");
  // 찾기·거르기, 신청 내역 펼치기
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [historyFor, setHistoryFor] = useState<number | null>(null);
  const [history, setHistory] = useState<{ id: number; programTitle: string; status: string; appliedAt: string }[] | null>(null);

  useEffect(() => {
    try {
      setMyId(JSON.parse(localStorage.getItem("user") || "null")?.id ?? null);
    } catch {
      setMyId(null);
    }
    fetchUsers();
    fetch("/api/companies", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setCompanies(d))
      .catch(() => {});
  }, []);

  // 관리자 지정 권한: 이 권한이 있는 관리자만 다른 회원을 관리자로 만들거나 관리자를 내리고 지울 수 있다
  const iCanGrant = users.some((u) => u.id === myId && u.role === "ADMIN" && u.canGrantAdmin);

  const patchUser = async (userId: number, body: Record<string, unknown>) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "처리하지 못했어요.");
        return false;
      }
      fetchUsers();
      return true;
    } catch (error) {
      console.error("Failed to update user", error);
      alert("처리하지 못했어요. 인터넷 연결을 확인해 주세요.");
      return false;
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users");

      if (!res.ok) {
        const text = await res.text();
        console.error("Server response:", text);
        throw new Error(`HTTP error! status: ${res.status}, body: ${text}`);
      }

      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error("Failed to fetch", error);
      alert(`회원 목록을 불러오는데 실패했습니다: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (user: User, newRole: string) => {
    if (newRole === user.role) {
      setEditingId(null);
      return;
    }
    if (newRole === "ADMIN" && !confirm(`${user.name}님(${user.email})을 관리자로 지정할까요?
관리자는 센터 소식, 입주기업, 회원 정보 등 관리 화면의 모든 내용을 고칠 수 있습니다.`)) return;
    const body: Record<string, unknown> = { role: newRole };
    if (COMPANY_ROLES.includes(newRole)) {
      if (cardChoice.startsWith("link:")) {
        body.companyAction = "link";
        body.companyId = Number(cardChoice.slice(5));
        body.companyName = companies.find((c) => c.id === body.companyId)?.name;
      } else {
        body.companyAction = cardChoice;
        body.companyName = cardChoice === "create" ? newCompanyName.trim() : user.company;
        if (cardChoice === "create" && !newCompanyName.trim()) {
          alert("새로 만들 기업 카드의 기업명을 적어 주세요.");
          return;
        }
      }
    }
    if (await patchUser(user.id, body)) setEditingId(null);
  };

  const handleGrantToggle = async (user: User) => {
    const giving = !user.canGrantAdmin;
    const message = giving
      ? `${user.name}님에게 관리자 지정 권한을 줄까요?
이 권한이 있으면 다른 회원을 관리자로 만들거나, 관리자를 내리고 지울 수 있습니다.`
      : `${user.name}님의 관리자 지정 권한을 거둘까요?
관리자 권한은 그대로 남습니다.`;
    if (!confirm(message)) return;
    await patchUser(user.id, { canGrantAdmin: giving });
  };

  // 메일을 받지 못하는 회원을 위해 관리자가 이메일 인증을 대신 처리
  const handleEmailVerify = async (user: User) => {
    if (!confirm(`${user.name}님(${user.email})의 이메일 인증을 관리자가 대신 처리할까요?
본인 확인을 한 경우에만 처리해 주세요.`)) return;
    try {
      await patchUser(user.id, { emailVerified: true });
    } catch (error) {
      console.error("Failed to update user", error);
    }
  };

  const handleDelete = async (userId: number) => {
    if (!confirm("이 회원을 삭제할까요? 되돌릴 수 없어요.\n프로그램 신청 기록은 신청자 이름·소속 기업과 함께 남아 누계에 그대로 쓰이고, 센터 일정 참여 응답과 댓글은 함께 지워져요.")) return;

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "삭제하지 못했어요.");
        return;
      }
      fetchUsers();
    } catch (error) {
      console.error("Failed to delete", error);
      alert("삭제하지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
  };

  const shownUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => roleFilter === "ALL" || u.role === roleFilter)
      .filter((u) => !q || [u.name, u.email, u.company ?? "", u.phone ?? ""].join(" ").toLowerCase().includes(q));
  }, [users, query, roleFilter]);

  const toggleHistory = async (user: User) => {
    if (historyFor === user.id) {
      setHistoryFor(null);
      return;
    }
    setHistoryFor(user.id);
    setHistory(null);
    try {
      const res = await fetch(`/api/applications?userId=${user.id}`, { cache: "no-store" });
      const data = await res.json().catch(() => []);
      setHistory(Array.isArray(data) ? data : []);
    } catch {
      setHistory([]);
    }
  };

  const exportUsers = () =>
    downloadCsv(
      `회원목록_${stamp()}`,
      ["이름", "이메일", "등급", "관리자 지정 권한", "소속 기업", "직책", "연락처", "메일 인증", "가입일", "최근 로그인", "로그인 횟수", "프로그램 신청 수"],
      shownUsers.map((u) => [
        u.name,
        u.email,
        roleLabels[u.role] ?? u.role,
        u.role === "ADMIN" ? (u.canGrantAdmin ? "있음" : "없음") : "",
        u.company ?? "",
        u.position ?? "",
        u.phone ?? "",
        u.emailVerifiedAt ? "완료" : "미인증",
        new Date(u.createdAt).toLocaleDateString("ko-KR"),
        u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("ko-KR") : "",
        u.loginCount,
        u._count?.applications ?? 0,
      ])
    );

  const startEdit = (user: User) => {
    setEditingId(user.id);
    setSelectedRole(user.role);
    // 기본 선택: 이미 연결된 카드가 있으면 유지, 같은 이름의 카드가 있으면 연결, 없으면 새로 만들기
    const same = user.company ? companies.find((c) => squash(c.name) === squash(user.company!)) : undefined;
    setCardChoice(user.companyId ? "keep" : same ? `link:${same.id}` : "create");
    setNewCompanyName(user.company ?? "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setSelectedRole("");
  };

  if (isLoading) {
    return <div className="text-center text-muted">로딩 중...</div>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">회원 관리</h2>
        <div className="flex items-center gap-3 text-sm text-muted">
          <span>
            {shownUsers.length === users.length ? `총 ${users.length}명` : `${users.length}명 중 ${shownUsers.length}명`}
          </span>
          <button type="button" className="sb-btn" onClick={exportUsers} disabled={shownUsers.length === 0}>
            엑셀로 내려받기
          </button>
        </div>
      </div>

      <div className="mb-4" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)", gap: 10 }}>
        <div className="sb-field">
          <label htmlFor="um-q">회원 찾기</label>
          <input id="um-q" className="sb-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이름, 이메일, 소속 기업, 연락처" />
        </div>
        <div className="sb-field">
          <label htmlFor="um-role">등급</label>
          <select id="um-role" className="sb-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="ALL">전체 등급</option>
            {Object.entries(roleLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label} ({users.filter((u) => u.role === key).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Role Legend */}
      <div className="mb-6 flex flex-wrap gap-3 rounded-lg bg-surface p-4">
        <div className="text-sm font-medium text-ink">역할 안내:</div>
        {Object.entries(roleLabels).map(([key, label]) => (
          <span
            key={key}
            className={`rounded-full px-3 py-1 text-xs font-medium ${roleColors[key]}`}
          >
            {label}
          </span>
        ))}
      </div>

      <p className="mb-6 rounded-lg bg-surface p-4 text-sm leading-relaxed text-muted">
        <b className="text-ink">관리자 지정 권한</b>이 있는 관리자만 다른 회원을 관리자로 만들거나, 관리자를 내리고 지울 수 있습니다.
        {iCanGrant
          ? " 지금 로그인한 계정에는 이 권한이 있습니다. 새로 가입한 회원의 \"역할 변경\"에서 관리자를 고르면 됩니다."
          : " 지금 로그인한 계정에는 이 권한이 없어서, 일반 회원과 기업 회원 사이의 변경만 할 수 있습니다."}
      </p>

      {/* Users Table */}
      <div className="space-y-3">
        {shownUsers.map((user) => (
          <div
            key={user.id}
            className="rounded-lg bg-surface p-4 transition-colors hover:bg-ink-tint"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* User Info */}
              <div className="flex-1">
                <div className="mb-2 flex items-center gap-3">
                  <h3 className="font-semibold text-ink">{user.name}</h3>
                  <span className="text-sm text-muted">{user.email}</span>
                  {user.company && <span className="text-sm text-ink">· {user.company}</span>}
                  {!user.emailVerifiedAt && (
                    <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs text-warn">
                      메일 미인증
                    </span>
                  )}
                </div>

                {/* Role Display/Edit */}
                {editingId === user.id ? (
                  <>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="appearance-none rounded-lg border border-line bg-surface px-3 py-1 text-sm text-ink focus:border-accent focus:outline-none [&>option]:bg-surface [&>option]:text-ink"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                        backgroundPosition: 'right 0.5rem center',
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '1.5em 1.5em',
                        paddingRight: '2.5rem'
                      }}
                    >
                      {Object.entries(roleLabels).map(([key, label]) => (
                        <option key={key} value={key} disabled={key === "ADMIN" && !iCanGrant}>
                          {key === "ADMIN" && !iCanGrant ? `${label} (지정 권한 필요)` : label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleRoleChange(user, selectedRole)}
                      className="rounded-lg bg-accent px-3 py-1 text-sm text-accent-ink hover:opacity-90"
                    >
                      저장
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="rounded-lg bg-ink-tint px-3 py-1 text-sm text-ink hover:bg-ink-tint"
                    >
                      취소
                    </button>
                  </div>
                  {COMPANY_ROLES.includes(selectedRole) && selectedRole !== user.role && (
                    <div className="sb-field" style={{ marginTop: 10, maxWidth: 560 }}>
                      <label htmlFor={`um-card-${user.id}`}>공개 화면의 기업 카드</label>
                      <select
                        id={`um-card-${user.id}`}
                        className="sb-select"
                        value={cardChoice}
                        onChange={(e) => setCardChoice(e.target.value)}
                      >
                        {user.companyId && (
                          <option value="keep">
                            지금 연결된 카드 유지 ({companies.find((c) => c.id === user.companyId)?.name ?? "연결됨"}) — 구분만 {roleLabels[selectedRole]}(으)로 변경
                          </option>
                        )}
                        <option value="create">새 기업 카드 만들기 (비공개로 시작)</option>
                        {companies.map((c) => (
                          <option key={c.id} value={`link:${c.id}`}>
                            기존 카드에 연결: {c.name} ({c.kind === "GRADUATED" ? "졸업기업" : "입주기업"}
                            {c.published ? "" : " · 비공개"})
                          </option>
                        ))}
                      </select>
                      {cardChoice === "create" && (
                        <input
                          className="sb-input"
                          style={{ marginTop: 8 }}
                          value={newCompanyName}
                          onChange={(e) => setNewCompanyName(e.target.value)}
                          placeholder="기업명"
                          aria-label="새 기업 카드의 기업명"
                          maxLength={100}
                        />
                      )}
                      <span className="sb-help">
                        &quot;기업 회원 승인&quot;과 똑같이 처리돼요. 연결된 회원은 마이페이지 &quot;우리 기업&quot;에서 카드 소개를 직접 고칠 수 있고, 승인 기록도 남아요.
                      </span>
                    </div>
                  )}
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        roleColors[user.role]
                      }`}
                    >
                      {roleLabels[user.role]}
                    </span>
                    {user.role === "ADMIN" && user.canGrantAdmin && (
                      <span className="rounded-full bg-ink-tint px-3 py-1 text-xs font-medium text-ink">
                        관리자 지정 권한
                      </span>
                    )}
                    {user.id === myId && <span className="text-xs font-medium text-accent">(나)</span>}
                    <span className="text-xs text-muted">
                      가입 {new Date(user.createdAt).toLocaleDateString("ko-KR")}
                      {" · "}
                      {user.lastLoginAt ? `최근 로그인 ${new Date(user.lastLoginAt).toLocaleDateString("ko-KR")}` : "로그인 기록 없음"}
                      {user.phone && ` · ${user.phone}`}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => toggleHistory(user)}
                  className="rounded-lg bg-ink-tint px-3 py-1 text-sm text-ink hover:opacity-90"
                  aria-expanded={historyFor === user.id}
                >
                  신청 내역 {user._count?.applications ?? 0}건
                </button>
                {!user.emailVerifiedAt && (
                  <button
                    onClick={() => handleEmailVerify(user)}
                    className="rounded-lg bg-ok-bg px-3 py-1 text-sm text-ok transition-colors hover:bg-ok-bg"
                  >
                    메일 인증 처리
                  </button>
                )}
                {user.role === "ADMIN" && iCanGrant && user.id !== myId && (
                  <button
                    onClick={() => handleGrantToggle(user)}
                    className="rounded-lg bg-ink-tint px-3 py-1 text-sm text-ink hover:opacity-90"
                  >
                    {user.canGrantAdmin ? "지정 권한 거두기" : "지정 권한 주기"}
                  </button>
                )}
                {(user.role !== "ADMIN" || (iCanGrant && user.id !== myId)) && (
                  <>
                    <button
                      onClick={() => startEdit(user)}
                      className="rounded-lg bg-accent-tint px-3 py-1 text-sm text-accent hover:bg-accent-tint"
                      disabled={editingId === user.id}
                    >
                      역할 변경
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="rounded-lg bg-danger-bg px-3 py-1 text-sm text-danger hover:bg-danger-bg"
                    >
                      삭제
                    </button>
                  </>
                )}
              </div>
            </div>

            {historyFor === user.id && (
              <div className="mt-4" aria-live="polite">
                {history === null ? (
                  <p className="text-sm text-muted">불러오는 중…</p>
                ) : history.length === 0 ? (
                  <p className="text-sm text-muted">프로그램 신청 내역이 없어요.</p>
                ) : (
                  <div className="sb-table-wrap">
                    <table className="sb-table">
                      <thead>
                        <tr>
                          <th>신청일</th>
                          <th>프로그램</th>
                          <th>상태</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((h) => (
                          <tr key={h.id}>
                            <td>{new Date(h.appliedAt).toLocaleDateString("ko-KR")}</td>
                            <td>{h.programTitle}</td>
                            <td>
                              <span className={`sb-status ${isApplicationStatus(h.status) ? APPLICATION_STATUS[h.status].tone : ""}`}>
                                {isApplicationStatus(h.status) ? APPLICATION_STATUS[h.status].label : h.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {users.length === 0 && (
          <div className="rounded-lg bg-surface p-8 text-center text-muted">
            등록된 사용자가 없습니다.
          </div>
        )}
        {users.length > 0 && shownUsers.length === 0 && (
          <div className="rounded-lg bg-surface p-8 text-center text-muted">찾는 회원이 없어요.</div>
        )}
      </div>
    </div>
  );
}
