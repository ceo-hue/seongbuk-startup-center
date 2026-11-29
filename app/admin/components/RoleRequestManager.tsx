"use client";

// 기업 회원 승인 — 일반 회원의 입주기업·졸업기업 승격 신청을 승인/반려
// 승인하면 회원 등급이 바뀌고, 신청서의 기업명·직책·연락처·사업자등록번호가 회원 정보에 반영된다.
import { useCallback, useEffect, useMemo, useState } from "react";

type Status = "PENDING" | "APPROVED" | "REJECTED";

interface RoleRequest {
  id: number;
  requestedRole: "RESIDENT_COMPANY" | "GRADUATED_COMPANY";
  companyName: string;
  position: string | null;
  phone: string;
  businessNumber: string | null;
  message: string | null;
  status: Status;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string;
  user: { id: number; email: string; name: string; role: string; company: string | null; phone: string | null; companyId: number | null };
}

interface CompanyCard {
  id: number;
  name: string;
  kind: string;
  published: boolean;
}

const ROLE_LABEL: Record<string, string> = {
  USER: "일반 회원",
  RESIDENT_COMPANY: "입주기업",
  GRADUATED_COMPANY: "졸업기업",
  ADMIN: "관리자",
};
const STATUS: Record<Status, { label: string; tone: string }> = {
  PENDING: { label: "검토 중", tone: "is-warn" },
  APPROVED: { label: "승인", tone: "is-ok" },
  REJECTED: { label: "반려", tone: "is-danger" },
};
const FILTERS: { key: "ALL" | Status; label: string }[] = [
  { key: "PENDING", label: "검토 중" },
  { key: "APPROVED", label: "승인" },
  { key: "REJECTED", label: "반려" },
  { key: "ALL", label: "전체" },
];

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export function RoleRequestManager({ onCountsChange }: { onCountsChange?: (pending: number) => void }) {
  const [list, setList] = useState<RoleRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<"ALL" | Status>("PENDING");
  const [notes, setNotes] = useState<Record<number, string>>({});
  // 기업 카드 연결 선택: keep / create / link:<id>
  const [links, setLinks] = useState<Record<number, string>>({});
  const [companies, setCompanies] = useState<CompanyCard[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ tone: "is-ok" | "is-danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/role-requests", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) {
        setLoadError(data?.error || "신청 목록을 불러오지 못했어요.");
        return;
      }
      // 관리자가 아니면 서버가 신청자 정보 없이 "내 신청"만 돌려준다 → 화면이 깨지지 않게 안내
      if (data.some((x: Partial<RoleRequest>) => !x.user)) {
        setLoadError("관리자 계정으로 다시 로그인해 주세요.");
        return;
      }
      setList(data);
    } catch {
      setLoadError("신청 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    fetch("/api/companies", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setCompanies(d))
      .catch(() => {});
  }, [load]);

  // 기본 선택: 이미 연결돼 있으면 유지, 같은 이름의 카드가 있으면 연결, 없으면 새로 만들기
  const defaultLink = (r: RoleRequest) => {
    if (r.user.companyId) return "keep";
    const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();
    const same = companies.find((c) => squash(c.name) === squash(r.companyName));
    return same ? `link:${same.id}` : "create";
  };

  const counts = useMemo(() => {
    const c = { ALL: list.length, PENDING: 0, APPROVED: 0, REJECTED: 0 } as Record<"ALL" | Status, number>;
    for (const r of list) c[r.status]++;
    return c;
  }, [list]);

  useEffect(() => {
    onCountsChange?.(counts.PENDING);
  }, [counts.PENDING, onCountsChange]);

  const shown = list.filter((r) => filter === "ALL" || r.status === filter);

  const decide = async (r: RoleRequest, status: "APPROVED" | "REJECTED") => {
    const note = (notes[r.id] ?? "").trim();
    if (status === "REJECTED" && !note) {
      setNotice({ tone: "is-danger", text: "반려할 때는 신청자에게 보일 사유를 메모에 적어 주세요." });
      return;
    }
    if (
      status === "APPROVED" &&
      !confirm(`${r.user.name}님을 ${ROLE_LABEL[r.requestedRole]} 회원으로 승격할까요?\n회원 등급과 기업 정보(${r.companyName})가 바로 바뀌어요.`)
    )
      return;
    setBusy(r.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/role-requests/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote: note,
          ...(() => {
            const sel = links[r.id] ?? defaultLink(r);
            return sel.startsWith("link:") ? { companyAction: "link", companyId: Number(sel.slice(5)) } : { companyAction: sel };
          })(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "처리하지 못했어요." });
        return;
      }
      setNotice({
        tone: "is-ok",
        text:
          status === "APPROVED"
            ? `${r.user.name}님을 ${ROLE_LABEL[r.requestedRole]} 회원으로 승격했어요. 다음에 사이트를 열면 바로 적용돼요.`
            : `${r.user.name}님의 신청을 반려했어요.`,
      });
      await load();
    } catch {
      setNotice({ tone: "is-danger", text: "처리하지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (r: RoleRequest) => {
    if (!confirm(`${r.user.name}님의 신청 기록을 삭제할까요? 회원 등급은 바뀌지 않아요.`)) return;
    setBusy(r.id);
    const res = await fetch(`/api/role-requests/${r.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    setNotice(res.ok ? { tone: "is-ok", text: "신청 기록을 삭제했어요." } : { tone: "is-danger", text: data.error || "삭제하지 못했어요." });
    if (res.ok) load();
  };

  return (
    <div className="sb-form" style={{ gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ font: "900 1.4rem var(--f-display)", letterSpacing: "-.03em" }}>기업 회원 승인</h2>
          <p className="sb-muted" style={{ fontSize: ".9rem", marginTop: 4 }}>
            일반 회원이 입주기업·졸업기업 회원으로 올려 달라고 신청한 내역이에요. 승인하면 회원 등급과 기업 정보가 바로 바뀌어요.
          </p>
        </div>
        <button type="button" className="sb-btn" onClick={load} disabled={loading}>
          {loading ? "불러오는 중…" : "새로고침"}
        </button>
      </div>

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

      <p role="status" aria-live="polite">
        {notice && (
          <span className={`sb-alert ${notice.tone}`} style={{ display: "block" }}>
            {notice.text}
          </span>
        )}
      </p>

      {loadError ? (
        <div className="sb-empty">
          <b>{loadError}</b>
          <button type="button" className="sb-btn" onClick={load} style={{ marginTop: 10 }}>
            다시 시도
          </button>
        </div>
      ) : loading && list.length === 0 ? (
        <p className="sb-muted">불러오는 중…</p>
      ) : shown.length === 0 ? (
        <div className="sb-empty">
          <b>{filter === "PENDING" ? "검토할 신청이 없어요" : "해당하는 신청이 없어요"}</b>
          {list.length === 0 && <p>회원이 마이페이지의 "기업 회원 신청"에서 신청하면 여기에 나타나요.</p>}
        </div>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
          {shown.map((r) => (
            <li key={r.id} className="sb-panel" style={{ gap: 12 }}>
              <div>
                <div className="sb-kind" style={{ marginBottom: 4 }}>
                  <span className={`sb-status ${STATUS[r.status].tone}`}>{STATUS[r.status].label}</span>
                  <span>신청 {fmt(r.createdAt)}</span>
                </div>
                <b style={{ fontSize: "1.08rem" }}>
                  {r.user.name} · {ROLE_LABEL[r.user.role]} → <span style={{ color: "var(--accent)" }}>{ROLE_LABEL[r.requestedRole]}</span>
                </b>
              </div>

              <dl className="sb-dl">
                <dt>기업명</dt>
                <dd>{r.companyName}</dd>
                {r.position && (
                  <>
                    <dt>직책</dt>
                    <dd>{r.position}</dd>
                  </>
                )}
                <dt>연락</dt>
                <dd>
                  <a href={`tel:${r.phone.replace(/[^0-9+]/g, "")}`}>{r.phone}</a> · <a href={`mailto:${r.user.email}`}>{r.user.email}</a>
                </dd>
                {r.businessNumber && (
                  <>
                    <dt>사업자번호</dt>
                    <dd>{r.businessNumber}</dd>
                  </>
                )}
                {r.message && (
                  <>
                    <dt>전할 말</dt>
                    <dd style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}>{r.message}</dd>
                  </>
                )}
                {r.reviewedAt && (
                  <>
                    <dt>처리</dt>
                    <dd>
                      {fmt(r.reviewedAt)} · {r.reviewedBy}
                      {r.reviewNote && <div style={{ fontWeight: 400 }}>메모: {r.reviewNote}</div>}
                    </dd>
                  </>
                )}
              </dl>

              {r.status === "PENDING" && (
                <div className="sb-field">
                  <label htmlFor={`rr-link-${r.id}`}>공개 화면의 기업 카드</label>
                  <select
                    id={`rr-link-${r.id}`}
                    className="sb-select"
                    value={links[r.id] ?? defaultLink(r)}
                    onChange={(e) => setLinks((l) => ({ ...l, [r.id]: e.target.value }))}
                  >
                    {r.user.companyId && (
                      <option value="keep">
                        지금 연결된 카드 유지 ({companies.find((c) => c.id === r.user.companyId)?.name ?? "연결됨"}) — 구분만 {ROLE_LABEL[r.requestedRole]}로 변경
                      </option>
                    )}
                    <option value="create">새 기업 카드 만들기 — &quot;{r.companyName}&quot; (비공개로 시작)</option>
                    {companies.map((c) => (
                      <option key={c.id} value={`link:${c.id}`}>
                        기존 카드에 연결: {c.name} ({c.kind === "GRADUATED" ? "졸업기업" : "입주기업"}
                        {c.published ? "" : " · 비공개"})
                      </option>
                    ))}
                  </select>
                  <span className="sb-help">
                    연결하면 이 회원이 마이페이지 &quot;우리 기업&quot;에서 카드 소개를 직접 고칠 수 있어요. 새로 만든 카드는 공개 화면에 바로 나오지 않고, 입주기업 관리에서 공개로 바꿀 때 나타나요.
                  </span>
                </div>
              )}

              {r.status === "PENDING" && (
                <div className="sb-field">
                  <label htmlFor={`rr-note-${r.id}`}>
                    신청자에게 보일 메모 <span className="sb-muted">(반려할 때는 필수)</span>
                  </label>
                  <textarea
                    id={`rr-note-${r.id}`}
                    className="sb-textarea"
                    style={{ minHeight: 70 }}
                    value={notes[r.id] ?? ""}
                    maxLength={500}
                    onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                    placeholder="예: 입주 계약 확인이 필요해요. 센터로 연락 주세요."
                  />
                </div>
              )}

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {r.status === "PENDING" && (
                  <>
                    <button type="button" className="sb-btn is-primary" disabled={busy === r.id} onClick={() => decide(r, "APPROVED")}>
                      {ROLE_LABEL[r.requestedRole]}(으)로 승인
                    </button>
                    <button type="button" className="sb-btn" disabled={busy === r.id} onClick={() => decide(r, "REJECTED")} style={{ color: "var(--danger)" }}>
                      반려
                    </button>
                  </>
                )}
                <button type="button" className="sb-btn" disabled={busy === r.id} onClick={() => remove(r)} style={{ marginLeft: "auto" }}>
                  기록 삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
