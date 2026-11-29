"use client";

// 프로그램 신청 관리 — 신청 목록을 보고 승인·반려·검토 중으로 되돌리기·삭제.
// 데이터: GET /api/applications (관리자는 전체), PATCH/DELETE /api/applications/[id]
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Status = "PENDING" | "APPROVED" | "REJECTED";

interface Application {
  id: number;
  programId: number | null;
  programTitle: string;
  status: Status;
  appliedAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  message: string | null;
  user: { id: number; email: string; name: string; role: string; company: string | null; phone: string | null };
}

const STATUS: Record<Status, { label: string; tone: string }> = {
  PENDING: { label: "검토 중", tone: "is-warn" },
  APPROVED: { label: "승인", tone: "is-ok" },
  REJECTED: { label: "반려", tone: "is-danger" },
};

const ROLE_LABEL: Record<string, string> = {
  USER: "일반 회원",
  RESIDENT_COMPANY: "입주기업",
  GRADUATED_COMPANY: "졸업기업",
  ADMIN: "관리자",
};

const FILTERS: { key: "ALL" | Status; label: string }[] = [
  { key: "PENDING", label: "검토 중" },
  { key: "APPROVED", label: "승인" },
  { key: "REJECTED", label: "반려" },
  { key: "ALL", label: "전체" },
];

function fmt(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function ApplicationManager({ onCountsChange }: { onCountsChange?: (pending: number) => void }) {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<"ALL" | Status>("PENDING");
  const [program, setProgram] = useState("ALL");
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ tone: "is-ok" | "is-danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/applications", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) {
        setLoadError(data?.error || "신청 목록을 불러오지 못했어요.");
        return;
      }
      setApps(data);
    } catch {
      setLoadError("신청 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { ALL: apps.length, PENDING: 0, APPROVED: 0, REJECTED: 0 } as Record<"ALL" | Status, number>;
    for (const a of apps) c[a.status]++;
    return c;
  }, [apps]);

  useEffect(() => {
    onCountsChange?.(counts.PENDING);
  }, [counts.PENDING, onCountsChange]);

  const programs = useMemo(() => Array.from(new Set(apps.map((a) => a.programTitle))).sort(), [apps]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => filter === "ALL" || a.status === filter)
      .filter((a) => program === "ALL" || a.programTitle === program)
      .filter((a) => !q || [a.user.name, a.user.email, a.user.company ?? "", a.user.phone ?? ""].join(" ").toLowerCase().includes(q));
  }, [apps, filter, program, query]);

  const update = async (a: Application, status: Status) => {
    if (status === "REJECTED" && !(notes[a.id] ?? "").trim()) {
      setNotice({ tone: "is-danger", text: "반려할 때는 신청자에게 보일 사유를 메모에 적어 주세요." });
      return;
    }
    setBusy(a.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/applications/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: notes[a.id] ?? a.reviewNote ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "상태를 바꾸지 못했어요." });
        return;
      }
      setApps((list) => list.map((x) => (x.id === a.id ? { ...x, ...data, user: x.user } : x)));
      setNotice({ tone: "is-ok", text: `${a.user.name}님의 "${a.programTitle}" 신청을 ${STATUS[status].label}(으)로 바꿨어요.` });
    } catch {
      setNotice({ tone: "is-danger", text: "상태를 바꾸지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (a: Application) => {
    if (!confirm(`${a.user.name}님의 "${a.programTitle}" 신청을 삭제할까요?\n삭제하면 되돌릴 수 없고, 신청자의 마이페이지에서도 사라져요.`)) return;
    setBusy(a.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/applications/${a.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "삭제하지 못했어요." });
        return;
      }
      setApps((list) => list.filter((x) => x.id !== a.id));
      setNotice({ tone: "is-ok", text: "신청을 삭제했어요." });
    } catch {
      setNotice({ tone: "is-danger", text: "삭제하지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="sb-form" style={{ gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ font: "900 1.4rem var(--f-display)", letterSpacing: "-.03em" }}>프로그램 신청 관리</h2>
          <p className="sb-muted" style={{ fontSize: ".9rem", marginTop: 4 }}>
            신청을 확인하고 승인하거나 반려하세요. 결과와 메모는 신청자의 마이페이지와 프로그램 화면에 바로 보여요.
          </p>
        </div>
        <button type="button" className="sb-btn" onClick={load} disabled={loading}>
          {loading ? "불러오는 중…" : "새로고침"}
        </button>
      </div>

      {/* 상태별 개수 + 거르기 */}
      <nav className="sb-filter" aria-label="신청 상태" style={{ marginBottom: 0 }}>
        {FILTERS.map((f) => (
          <a
            key={f.key}
            href={`#${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setFilter(f.key);
            }}
          >
            {f.label} <b style={{ marginLeft: 6 }}>{counts[f.key]}</b>
          </a>
        ))}
      </nav>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", gap: 10 }}>
        <div className="sb-field">
          <label htmlFor="app-program">프로그램</label>
          <select id="app-program" className="sb-select" value={program} onChange={(e) => setProgram(e.target.value)}>
            <option value="ALL">전체 프로그램</option>
            {programs.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="sb-field">
          <label htmlFor="app-q">신청자 찾기</label>
          <input id="app-q" className="sb-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이름, 이메일, 소속, 연락처" />
        </div>
      </div>

      <p role="status" aria-live="polite" style={{ minHeight: 0 }}>
        {notice && <span className={`sb-alert ${notice.tone}`} style={{ display: "block" }}>{notice.text}</span>}
      </p>

      {loadError ? (
        <div className="sb-empty">
          <b>{loadError}</b>
          <button type="button" className="sb-btn" onClick={load} style={{ marginTop: 10 }}>
            다시 시도
          </button>
        </div>
      ) : loading && apps.length === 0 ? (
        <p className="sb-muted">불러오는 중…</p>
      ) : shown.length === 0 ? (
        <div className="sb-empty">
          <b>{filter === "PENDING" ? "검토할 신청이 없어요" : "해당하는 신청이 없어요"}</b>
          {apps.length === 0 && <p>회원이 프로그램 화면에서 "신청하기"를 누르면 여기에 나타나요.</p>}
        </div>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
          {shown.map((a) => {
            const s = STATUS[a.status];
            const note = notes[a.id] ?? a.reviewNote ?? "";
            return (
              <li key={a.id} className="sb-panel" style={{ gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="sb-kind" style={{ marginBottom: 4 }}>
                      <span className={`sb-status ${s.tone}`}>{s.label}</span>
                      <span>신청 {fmt(a.appliedAt)}</span>
                    </div>
                    <b style={{ fontSize: "1.08rem" }}>
                      {a.programId ? (
                        <Link href={`/programs/${a.programId}`} target="_blank" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                          {a.programTitle}
                        </Link>
                      ) : (
                        a.programTitle
                      )}
                    </b>
                  </div>
                </div>

                <dl className="sb-dl">
                  <dt>신청자</dt>
                  <dd>
                    {a.user.name} <span className="sb-muted">· {ROLE_LABEL[a.user.role] ?? a.user.role}</span>
                  </dd>
                  {a.user.company && (
                    <>
                      <dt>소속</dt>
                      <dd>{a.user.company}</dd>
                    </>
                  )}
                  <dt>연락</dt>
                  <dd>
                    <a href={`mailto:${a.user.email}`}>{a.user.email}</a>
                    {a.user.phone && (
                      <>
                        {" · "}
                        <a href={`tel:${a.user.phone.replace(/[^0-9+]/g, "")}`}>{a.user.phone}</a>
                      </>
                    )}
                  </dd>
                  {a.message && (
                    <>
                      <dt>하고 싶은 말</dt>
                      <dd style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}>{a.message}</dd>
                    </>
                  )}
                  {a.reviewedAt && (
                    <>
                      <dt>처리</dt>
                      <dd>
                        {fmt(a.reviewedAt)} · {a.reviewedBy}
                      </dd>
                    </>
                  )}
                </dl>

                <div className="sb-field">
                  <label htmlFor={`note-${a.id}`}>신청자에게 보일 메모 {a.status === "PENDING" && <span className="sb-muted">(반려할 때는 필수)</span>}</label>
                  <textarea
                    id={`note-${a.id}`}
                    className="sb-textarea"
                    style={{ minHeight: 70 }}
                    value={note}
                    maxLength={500}
                    onChange={(e) => setNotes((n) => ({ ...n, [a.id]: e.target.value }))}
                    placeholder="예: 4월 1일 오리엔테이션에 참석해 주세요. / 이번 기수는 정원이 마감되었습니다."
                  />
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {a.status !== "APPROVED" && (
                    <button type="button" className="sb-btn is-primary" disabled={busy === a.id} onClick={() => update(a, "APPROVED")}>
                      승인
                    </button>
                  )}
                  {a.status !== "REJECTED" && (
                    <button type="button" className="sb-btn" disabled={busy === a.id} onClick={() => update(a, "REJECTED")} style={{ color: "var(--danger)" }}>
                      반려
                    </button>
                  )}
                  {a.status !== "PENDING" && (
                    <button type="button" className="sb-btn" disabled={busy === a.id} onClick={() => update(a, "PENDING")}>
                      검토 중으로 되돌리기
                    </button>
                  )}
                  {a.status !== "PENDING" && notes[a.id] !== undefined && notes[a.id] !== (a.reviewNote ?? "") && (
                    <button type="button" className="sb-btn" disabled={busy === a.id} onClick={() => update(a, a.status)}>
                      메모만 저장
                    </button>
                  )}
                  <button type="button" className="sb-btn" disabled={busy === a.id} onClick={() => remove(a)} style={{ marginLeft: "auto" }}>
                    삭제
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
