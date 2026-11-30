"use client";

// 프로그램 신청 관리 — 승인·반려, 참석·수료·불참 처리(여러 건 한 번에), 취소, 엑셀 내려받기.
// 기록은 지우지 않는다. 상태 순서: lib/application-status.ts
// 데이터: GET/PATCH(일괄) /api/applications, PATCH/DELETE(취소) /api/applications/[id]
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  APPLICATION_STATUS,
  APPLICATION_STATUSES,
  RESULT_STATUSES,
  nextStatuses,
  type ApplicationStatus,
} from "@/lib/application-status";
import { downloadCsv, stamp } from "@/lib/csv";

interface Application {
  id: number;
  programId: number | null;
  programTitle: string;
  status: ApplicationStatus;
  appliedAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  resultAt: string | null;
  resultBy: string | null;
  canceledAt: string | null;
  canceledBy: string | null;
  message: string | null;
  applicantName: string;
  applicantEmail: string;
  applicantRole: string;
  companyName: string | null;
  user: { id: number; email: string; name: string; role: string; company: string | null; phone: string | null } | null;
  program: { id: number; capacity: number | null } | null;
}

const ROLE_LABEL: Record<string, string> = {
  USER: "일반 회원",
  RESIDENT_COMPANY: "입주기업",
  GRADUATED_COMPANY: "졸업기업",
  ADMIN: "관리자",
};

type Filter = "ALL" | ApplicationStatus;
const FILTERS: Filter[] = ["PENDING", "APPROVED", "ATTENDED", "COMPLETED", "NO_SHOW", "REJECTED", "CANCELED", "ALL"];

/** 버튼 이름: 지금 상태에서 그 상태로 바꿀 때 */
const ACTION_LABEL = (from: ApplicationStatus, to: ApplicationStatus) => {
  if (to === "PENDING") return "검토 중으로 되돌리기";
  if (to === "APPROVED") return RESULT_STATUSES.includes(from) ? "참석 결과 지우기" : "승인";
  if (to === "CANCELED") return "취소 처리";
  return APPLICATION_STATUS[to].label;
};

function fmt(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

const who = (a: Application) => ({
  name: a.user?.name ?? a.applicantName,
  email: a.user?.email ?? a.applicantEmail,
  phone: a.user?.phone ?? null,
  company: a.companyName ?? a.user?.company ?? null,
  role: a.applicantRole,
  left: !a.user,
});

export function ApplicationManager({ onCountsChange }: { onCountsChange?: (pending: number) => void }) {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [program, setProgram] = useState("ALL");
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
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
      setSelected(new Set());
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
    const c = Object.fromEntries([...APPLICATION_STATUSES, "ALL"].map((k) => [k, 0])) as Record<Filter, number>;
    c.ALL = apps.length;
    for (const a of apps) c[a.status] = (c[a.status] ?? 0) + 1;
    return c;
  }, [apps]);

  useEffect(() => {
    onCountsChange?.(counts.PENDING);
  }, [counts.PENDING, onCountsChange]);

  const programs = useMemo(() => Array.from(new Set(apps.map((a) => a.programTitle))).sort(), [apps]);

  // 고른 프로그램의 정원과 승인 인원
  const seats = useMemo(() => {
    if (program === "ALL") return null;
    const list = apps.filter((a) => a.programTitle === program);
    const capacity = list.find((a) => a.program?.capacity)?.program?.capacity ?? null;
    const taken = list.filter((a) => ["APPROVED", "ATTENDED", "COMPLETED", "NO_SHOW"].includes(a.status)).length;
    return { capacity, taken };
  }, [apps, program]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => filter === "ALL" || a.status === filter)
      .filter((a) => program === "ALL" || a.programTitle === program)
      .filter((a) => {
        if (!q) return true;
        const w = who(a);
        return [w.name, w.email, w.company ?? "", w.phone ?? ""].join(" ").toLowerCase().includes(q);
      });
  }, [apps, filter, program, query]);

  const shownSelected = shown.filter((a) => selected.has(a.id));
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSelected((s) => (shownSelected.length === shown.length ? new Set([...s].filter((id) => !shown.some((a) => a.id === id))) : new Set([...s, ...shown.map((a) => a.id)])));

  const update = async (a: Application, status: ApplicationStatus) => {
    const note = (notes[a.id] ?? a.reviewNote ?? "").trim();
    if (status === "REJECTED" && !note) {
      setNotice({ tone: "is-danger", text: "반려할 때는 신청자에게 보일 사유를 메모에 적어 주세요." });
      return;
    }
    if (status === "CANCELED" && !confirm(`${who(a).name}님의 "${a.programTitle}" 신청을 취소 처리할까요?\n기록은 "취소"로 남고, 필요하면 검토 중으로 되돌릴 수 있어요.`)) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/applications/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "상태를 바꾸지 못했어요." });
        return;
      }
      setApps((list) => list.map((x) => (x.id === a.id ? { ...x, ...data, user: x.user, program: x.program } : x)));
      setNotes((n) => {
        const { [a.id]: _, ...rest } = n;
        return rest;
      });
      setNotice({
        tone: "is-ok",
        text: status === a.status ? "메모를 저장했어요." : `${who(a).name}님의 "${a.programTitle}" 신청을 ${APPLICATION_STATUS[status].label}(으)로 바꿨어요.`,
      });
    } catch {
      setNotice({ tone: "is-danger", text: "상태를 바꾸지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setBusy(false);
    }
  };

  const bulk = async (status: ApplicationStatus) => {
    const ids = shownSelected.map((a) => a.id);
    if (ids.length === 0) return;
    if (!confirm(`고른 ${ids.length}건을 "${APPLICATION_STATUS[status].label}"(으)로 바꿀까요?`)) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "일괄 처리하지 못했어요." });
        return;
      }
      const failed: { id: number; error: string }[] = data.failed ?? [];
      await load();
      setNotice(
        failed.length
          ? { tone: "is-danger", text: `${data.done?.length ?? 0}건을 바꿨고, ${failed.length}건은 바꾸지 못했어요. (${failed[0].error})` }
          : { tone: "is-ok", text: `${ids.length}건을 ${APPLICATION_STATUS[status].label}(으)로 바꿨어요.` }
      );
    } catch {
      setNotice({ tone: "is-danger", text: "일괄 처리하지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setBusy(false);
    }
  };

  const exportShown = () =>
    downloadCsv(
      `프로그램신청_${program === "ALL" ? "전체" : program}_${stamp()}`,
      ["신청일", "프로그램", "신청자", "이메일", "연락처", "소속 기업", "신청 당시 등급", "상태", "검토", "참석 결과 처리", "취소", "신청자에게 보인 메모", "하고 싶은 말"],
      shown.map((a) => {
        const w = who(a);
        return [
          fmt(a.appliedAt),
          a.programTitle,
          w.name + (w.left ? " (탈퇴)" : ""),
          w.email,
          w.phone ?? "",
          w.company ?? "",
          ROLE_LABEL[w.role] ?? w.role,
          APPLICATION_STATUS[a.status]?.label ?? a.status,
          a.reviewedAt ? `${fmt(a.reviewedAt)} ${a.reviewedBy ?? ""}` : "",
          a.resultAt ? `${fmt(a.resultAt)} ${a.resultBy ?? ""}` : "",
          a.canceledAt ? `${fmt(a.canceledAt)} ${a.canceledBy ?? ""}` : "",
          a.reviewNote ?? "",
          a.message ?? "",
        ];
      })
    );

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ font: "900 1.4rem var(--f-display)", letterSpacing: "-.03em" }}>프로그램 신청 관리</h2>
          <p className="sb-muted" style={{ fontSize: ".9rem", marginTop: 4 }}>
            신청을 승인하거나 반려하고, 프로그램이 끝나면 참석·수료·불참을 매겨 주세요. 여러 건을 골라 한 번에 바꿀 수 있어요. 기록은 지워지지 않고 누계에 쓰여요.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="sb-btn" onClick={exportShown} disabled={shown.length === 0}>
            엑셀로 내려받기
          </button>
          <button type="button" className="sb-btn" onClick={load} disabled={loading}>
            {loading ? "불러오는 중…" : "새로고침"}
          </button>
        </div>
      </div>

      {/* 상태별 개수 + 거르기 */}
      <nav className="sb-filter" aria-label="신청 상태" style={{ marginBottom: 0 }}>
        {FILTERS.map((f) => (
          <a
            key={f}
            href={`#${f}`}
            aria-current={filter === f ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setFilter(f);
            }}
          >
            {f === "ALL" ? "전체" : APPLICATION_STATUS[f].label} <b style={{ marginLeft: 6 }}>{counts[f] ?? 0}</b>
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
          {seats && (
            <span className="sb-help">
              승인 {seats.taken}명{seats.capacity ? ` / 정원 ${seats.capacity}명` : " (정원 없음)"}
            </span>
          )}
        </div>
        <div className="sb-field">
          <label htmlFor="app-q">신청자 찾기</label>
          <input id="app-q" className="sb-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이름, 이메일, 소속, 연락처" />
        </div>
      </div>

      {shown.length > 0 && (
        <div className="sb-panel" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "10px 14px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
            <input type="checkbox" checked={shownSelected.length === shown.length} onChange={toggleAll} />
            보이는 신청 모두 고르기
          </label>
          <span className="sb-muted">· {shownSelected.length}건 고름</span>
          <span style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["APPROVED", "ATTENDED", "COMPLETED", "NO_SHOW"] as ApplicationStatus[]).map((s) => (
              <button key={s} type="button" className="sb-btn" disabled={busy || shownSelected.length === 0} onClick={() => bulk(s)}>
                고른 신청 {APPLICATION_STATUS[s].label}
              </button>
            ))}
          </span>
        </div>
      )}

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
            const s = APPLICATION_STATUS[a.status] ?? { label: a.status, tone: "" };
            const w = who(a);
            const note = notes[a.id] ?? a.reviewNote ?? "";
            const noteChanged = notes[a.id] !== undefined && notes[a.id] !== (a.reviewNote ?? "");
            return (
              <li key={a.id} className="sb-panel" style={{ gap: 12 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <input
                    type="checkbox"
                    aria-label={`${w.name}님의 ${a.programTitle} 신청 고르기`}
                    checked={selected.has(a.id)}
                    onChange={() => toggle(a.id)}
                    style={{ marginTop: 6 }}
                  />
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
                        <>
                          {a.programTitle} <span className="sb-muted">(삭제된 프로그램)</span>
                        </>
                      )}
                    </b>
                  </div>
                </div>

                <dl className="sb-dl">
                  <dt>신청자</dt>
                  <dd>
                    {w.name} <span className="sb-muted">· 신청 당시 {ROLE_LABEL[w.role] ?? w.role}{w.left ? " · 탈퇴한 회원" : ""}</span>
                  </dd>
                  {w.company && (
                    <>
                      <dt>소속</dt>
                      <dd>{w.company}</dd>
                    </>
                  )}
                  <dt>연락</dt>
                  <dd>
                    <a href={`mailto:${w.email}`}>{w.email}</a>
                    {w.phone && (
                      <>
                        {" · "}
                        <a href={`tel:${w.phone.replace(/[^0-9+]/g, "")}`}>{w.phone}</a>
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
                      <dt>검토</dt>
                      <dd>
                        {fmt(a.reviewedAt)} · {a.reviewedBy}
                      </dd>
                    </>
                  )}
                  {a.resultAt && (
                    <>
                      <dt>참석 결과</dt>
                      <dd>
                        {fmt(a.resultAt)} · {a.resultBy}
                      </dd>
                    </>
                  )}
                  {a.canceledAt && (
                    <>
                      <dt>취소</dt>
                      <dd>
                        {fmt(a.canceledAt)} · {a.canceledBy}
                      </dd>
                    </>
                  )}
                </dl>

                <div className="sb-field">
                  <label htmlFor={`note-${a.id}`}>
                    신청자에게 보일 메모 {a.status === "PENDING" && <span className="sb-muted">(반려할 때는 필수)</span>}
                  </label>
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
                  {nextStatuses(a.status).map((to) => (
                    <button
                      key={to}
                      type="button"
                      className={`sb-btn${to === "APPROVED" && a.status === "PENDING" ? " is-primary" : ""}`}
                      disabled={busy}
                      onClick={() => update(a, to)}
                      style={to === "REJECTED" || to === "NO_SHOW" ? { color: "var(--danger)" } : undefined}
                    >
                      {ACTION_LABEL(a.status, to)}
                    </button>
                  ))}
                  {noteChanged && (
                    <button type="button" className="sb-btn" disabled={busy} onClick={() => update(a, a.status)}>
                      메모만 저장
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
