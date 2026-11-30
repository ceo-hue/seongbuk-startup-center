"use client";

// 관리 화면 "작업 기록" — 누가 언제 무엇을 바꿨는지 (승인·반려·권한 변경·삭제·수정)
import { useCallback, useEffect, useState } from "react";
import { downloadCsv, stamp } from "@/lib/csv";

interface Log {
  id: number;
  eventType: string;
  action: string;
  resource: string | null;
  resourceId: string | null;
  userId: number | null;
  userName: string | null;
  details: string | null;
  createdAt: string;
}

const RESOURCES: [string, string][] = [
  ["", "전체"],
  ["Application", "프로그램 신청"],
  ["RoleRequest", "기업 회원 승인"],
  ["User", "회원"],
  ["Program", "프로그램"],
  ["CalendarEvent", "센터 일정"],
  ["Notice", "센터 소식"],
  ["Company", "입주기업"],
  ["Partner", "협력기관"],
];
const RESOURCE_LABEL: Record<string, string> = Object.fromEntries(RESOURCES.filter(([k]) => k));
const KIND: Record<string, string> = { DATA_CREATE: "만듦", DATA_UPDATE: "바꿈", DATA_DELETE: "지움" };

const WORD: Record<string, string> = {
  PENDING: "검토 중",
  APPROVED: "승인",
  REJECTED: "반려",
  CANCELED: "취소",
  ATTENDED: "참석",
  COMPLETED: "수료",
  NO_SHOW: "불참",
  USER: "일반 회원",
  RESIDENT_COMPANY: "입주기업",
  GRADUATED_COMPANY: "졸업기업",
  ADMIN: "관리자",
};
const word = (v: unknown) => WORD[String(v)] ?? String(v ?? "");

/** details(JSON)를 사람이 읽기 쉬운 한 줄로 */
function describe(raw: string | null): string {
  if (!raw) return "";
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    const parts: string[] = [];
    if (d.from || d.to) parts.push(`${word(d.from)} → ${word(d.to)}`);
    if (d.status && !d.to) parts.push(`상태: ${word(d.status)}`);
    if (d.role) parts.push(`등급: ${word(d.role)}`);
    if (d.requestedRole) parts.push(`신청 등급: ${word(d.requestedRole)}`);
    if (d.canGrantAdmin !== undefined) parts.push(`관리자 지정 권한: ${d.canGrantAdmin ? "있음" : "없음"}`);
    for (const k of ["title", "programTitle", "applicant", "companyName"]) if (d[k]) parts.push(String(d[k]));
    if (typeof d.reviewNote === "string") parts.push(d.reviewNote);
    if (Array.isArray(d.updatedFields) && d.updatedFields.length && parts.length === 0) parts.push(`바꾼 칸: ${d.updatedFields.join(", ")}`);
    if (d.by === "applicant") parts.push("신청자 본인");
    if (d.by === "member") parts.push("기업 회원이 직접");
    return parts.join(" · ");
  } catch {
    return raw.slice(0, 120);
  }
}

const fmt = (d: string) =>
  new Date(d).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

export function AuditLogViewer() {
  const [resource, setResource] = useState("");
  const [query, setQuery] = useState("");
  const [logs, setLogs] = useState<Log[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPage = useCallback(
    async (before?: number) => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({
          ...(resource ? { resource } : {}),
          ...(query.trim() ? { q: query.trim() } : {}),
          ...(before ? { before: String(before) } : {}),
        });
        const res = await fetch(`/api/admin/audit-logs?${qs}`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) throw new Error();
        setLogs((list) => (before ? [...list, ...data.logs] : data.logs));
        setMore(Boolean(data.more));
      } catch {
        setError("작업 기록을 불러오지 못했어요.");
      } finally {
        setLoading(false);
      }
    },
    [resource, query]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchPage(), 250);
    return () => clearTimeout(t);
  }, [fetchPage]);

  const exportLogs = () =>
    downloadCsv(
      `작업기록_${stamp()}`,
      ["시각", "작업한 사람", "대상", "대상 번호", "작업", "내용"],
      logs.map((l) => [
        fmt(l.createdAt),
        l.userName ?? "",
        RESOURCE_LABEL[l.resource ?? ""] ?? l.resource ?? "",
        l.resourceId ?? "",
        KIND[l.eventType] ?? l.eventType,
        describe(l.details),
      ])
    );

  return (
    <div className="sb-admin-stack">
      <div className="sb-admin-row">
        <div>
          <h2 style={{ font: "900 1.4rem var(--f-display)", letterSpacing: "-.03em" }}>작업 기록</h2>
          <p className="sb-muted" style={{ fontSize: ".9rem", marginTop: 4 }}>
            승인·반려, 참석 처리, 권한 변경, 수정·삭제를 누가 언제 했는지 남아요. 회원이 직접 한 신청·취소도 함께 보여요.
          </p>
        </div>
        <button type="button" className="sb-btn" onClick={exportLogs} disabled={logs.length === 0}>
          엑셀로 내려받기
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.4fr)", gap: 10 }}>
        <div className="sb-field">
          <label htmlFor="al-res">대상</label>
          <select id="al-res" className="sb-select" value={resource} onChange={(e) => setResource(e.target.value)}>
            {RESOURCES.map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="sb-field">
          <label htmlFor="al-q">찾기</label>
          <input id="al-q" className="sb-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="작업한 사람, 프로그램 이름, 대상 번호" />
        </div>
      </div>

      {error ? (
        <div className="sb-empty">
          <b>{error}</b>
        </div>
      ) : logs.length === 0 ? (
        <p className="sb-muted">{loading ? "불러오는 중…" : "기록이 없어요. 이 화면이 생긴 뒤의 작업부터 남아요."}</p>
      ) : (
        <>
          <div className="sb-table-wrap">
            <table className="sb-table">
              <thead>
                <tr>
                  <th>시각</th>
                  <th>작업한 사람</th>
                  <th>대상</th>
                  <th>작업</th>
                  <th>내용</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="is-muted">{fmt(l.createdAt)}</td>
                    <td>{l.userName ?? "—"}</td>
                    <td>
                      {RESOURCE_LABEL[l.resource ?? ""] ?? l.resource}
                      {l.resourceId && <span className="is-muted"> #{l.resourceId}</span>}
                    </td>
                    <td>{KIND[l.eventType] ?? l.eventType}</td>
                    <td style={{ whiteSpace: "normal", minWidth: 220 }}>{describe(l.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {more && (
            <button type="button" className="sb-btn" onClick={() => fetchPage(logs[logs.length - 1]?.id)} disabled={loading}>
              {loading ? "불러오는 중…" : "더 보기"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
