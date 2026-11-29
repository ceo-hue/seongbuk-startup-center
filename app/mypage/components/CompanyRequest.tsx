"use client";

// 마이페이지 — 기업 회원(입주기업·졸업기업) 승격 신청
// 일반 회원: 입주기업 또는 졸업기업으로 신청 / 입주기업 회원: 졸업기업으로 신청(졸업 처리)
import { useCallback, useEffect, useState } from "react";

type Status = "PENDING" | "APPROVED" | "REJECTED";
type CompanyRole = "RESIDENT_COMPANY" | "GRADUATED_COMPANY";

interface RoleRequest {
  id: number;
  requestedRole: CompanyRole;
  companyName: string;
  position: string | null;
  phone: string;
  businessNumber: string | null;
  message: string | null;
  status: Status;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

const ROLE_LABEL: Record<CompanyRole, string> = { RESIDENT_COMPANY: "입주기업", GRADUATED_COMPANY: "졸업기업" };
const STATUS: Record<Status, { label: string; tone: string }> = {
  PENDING: { label: "검토 중", tone: "is-warn" },
  APPROVED: { label: "승인", tone: "is-ok" },
  REJECTED: { label: "반려", tone: "is-danger" },
};

const fmt = (d: string) => new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });

export function CompanyRequest({ role }: { role: string }) {
  const options: CompanyRole[] = role === "RESIDENT_COMPANY" ? ["GRADUATED_COMPANY"] : ["RESIDENT_COMPANY", "GRADUATED_COMPANY"];
  const [list, setList] = useState<RoleRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ requestedRole: options[0], companyName: "", position: "", phone: "", businessNumber: "", message: "" });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "is-ok" | "is-danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/role-requests", { cache: "no-store" });
      const data = await res.json().catch(() => []);
      if (res.ok && Array.isArray(data)) setList(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pending = list.find((r) => r.status === "PENDING");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setNotice(null);
    try {
      const res = await fetch("/api/role-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "신청하지 못했어요." });
        return;
      }
      setNotice({ tone: "is-ok", text: "신청했어요. 센터에서 확인한 뒤 승인 여부를 이 화면에 알려 드려요." });
      await load();
    } catch {
      setNotice({ tone: "is-danger", text: "신청하지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setSending(false);
    }
  };

  const cancel = async (r: RoleRequest) => {
    if (!confirm("검토 중인 신청을 취소할까요?")) return;
    const res = await fetch(`/api/role-requests/${r.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setNotice(res.ok ? { tone: "is-ok", text: "신청을 취소했어요." } : { tone: "is-danger", text: data.error || "취소하지 못했어요." });
    if (res.ok) load();
  };

  return (
    <div className="sb-form" style={{ gap: 22 }}>
      <div>
        <h3 className="text-lg font-bold text-ink">기업 회원 신청</h3>
        <p className="mt-2 text-sm text-muted">
          센터에 입주했거나 졸업한 기업이라면 기업 회원으로 신청해 주세요. 승인되면 입주기업 캘린더와 회원 전용 소식을 볼 수 있어요.
          {role === "RESIDENT_COMPANY" && " 입주기업 회원은 졸업할 때 졸업기업으로 바꿔 달라고 신청할 수 있어요."}
        </p>
      </div>

      <p role="status" aria-live="polite">
        {notice && (
          <span className={`sb-alert ${notice.tone}`} style={{ display: "block" }}>
            {notice.text}
          </span>
        )}
      </p>

      {loading ? (
        <p className="sb-muted">불러오는 중…</p>
      ) : pending ? (
        <div className="sb-panel">
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className={`sb-status ${STATUS.PENDING.tone}`}>{STATUS.PENDING.label}</span>
            <b>{ROLE_LABEL[pending.requestedRole]} 회원 신청</b>
          </div>
          <p className="sb-muted" style={{ fontSize: ".92rem" }}>
            {fmt(pending.createdAt)}에 신청했어요. 센터에서 확인하고 있어요. 승인되면 이 화면과 상단 메뉴에 바로 반영돼요.
          </p>
          <dl className="sb-dl">
            <dt>기업명</dt>
            <dd>{pending.companyName}</dd>
            <dt>연락처</dt>
            <dd>{pending.phone}</dd>
          </dl>
          <div>
            <button type="button" className="sb-btn" onClick={() => cancel(pending)}>
              신청 취소
            </button>
          </div>
        </div>
      ) : (
        <form className="sb-form" onSubmit={submit}>
          <div className="sb-field">
            <span className="sb-lab" id="cr-role">
              신청 구분
            </span>
            <div className="sb-filter" role="radiogroup" aria-labelledby="cr-role" style={{ marginBottom: 0 }}>
              {options.map((o) => (
                <a
                  key={o}
                  href={`#${o}`}
                  role="radio"
                  aria-checked={form.requestedRole === o}
                  aria-current={form.requestedRole === o ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setForm({ ...form, requestedRole: o });
                  }}
                >
                  {ROLE_LABEL[o]}
                </a>
              ))}
            </div>
          </div>
          <div className="sb-field">
            <label htmlFor="cr-company">기업명 *</label>
            <input id="cr-company" className="sb-input" value={form.companyName} onChange={set("companyName")} required maxLength={100} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <div className="sb-field">
              <label htmlFor="cr-position">직책</label>
              <input id="cr-position" className="sb-input" value={form.position} onChange={set("position")} placeholder="예: 대표" maxLength={50} />
            </div>
            <div className="sb-field">
              <label htmlFor="cr-phone">연락처 *</label>
              <input id="cr-phone" className="sb-input" type="tel" value={form.phone} onChange={set("phone")} placeholder="010-0000-0000" required maxLength={30} />
            </div>
            <div className="sb-field">
              <label htmlFor="cr-bn">사업자등록번호</label>
              <input id="cr-bn" className="sb-input" value={form.businessNumber} onChange={set("businessNumber")} placeholder="000-00-00000" maxLength={20} />
            </div>
          </div>
          <div className="sb-field">
            <label htmlFor="cr-msg">센터에 전할 말</label>
            <textarea
              id="cr-msg"
              className="sb-textarea"
              value={form.message}
              onChange={set("message")}
              maxLength={1000}
              placeholder={form.requestedRole === "GRADUATED_COMPANY" ? "예: 2023년 입주, 2025년 졸업" : "예: 2025년 3월 B104호 입주"}
            />
          </div>
          <div>
            <button type="submit" className="sb-btn is-primary" disabled={sending}>
              {sending ? "보내는 중…" : `${ROLE_LABEL[form.requestedRole]} 회원으로 신청하기`}
            </button>
          </div>
        </form>
      )}

      {list.filter((r) => r.status !== "PENDING").length > 0 && (
        <section aria-label="지난 신청">
          <b style={{ display: "block", marginBottom: 8 }}>지난 신청</b>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
            {list
              .filter((r) => r.status !== "PENDING")
              .map((r) => (
                <li key={r.id} className="sb-panel" style={{ gap: 6 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <span className={`sb-status ${STATUS[r.status].tone}`}>{STATUS[r.status].label}</span>
                    <b>
                      {ROLE_LABEL[r.requestedRole]} · {r.companyName}
                    </b>
                    <span className="sb-muted" style={{ fontSize: ".85rem" }}>
                      {fmt(r.createdAt)} 신청
                    </span>
                  </div>
                  {r.reviewNote && <p style={{ fontSize: ".92rem" }}>센터 메모: {r.reviewNote}</p>}
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
