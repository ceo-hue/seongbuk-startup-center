"use client";

// 관리 화면 "현황·누계" — 기업별·프로그램별 신청 누계와 엑셀(CSV) 내려받기
// 세는 기준: lib/tally.ts (신청 = 취소 제외, 승인 = 한 번이라도 승인, 참석 = 참석+수료)
import { useCallback, useEffect, useMemo, useState } from "react";
import { downloadCsv, stamp } from "@/lib/csv";
import { APPLICATION_STATUS, isApplicationStatus } from "@/lib/application-status";
import type { Tally } from "@/lib/tally";

interface ProgramRow extends Tally {
  id: number;
  title: string;
  capacity: number | null;
  startDate: string | null;
  endDate: string | null;
  deleted: boolean;
}

interface CompanyRow extends Tally {
  key: string;
  companyId: number | null;
  name: string;
  kind: string | null;
  published: boolean | null;
  members: number;
  programs: number;
  eventsAttending: number;
}

interface Stats {
  totals: Tally;
  members: number;
  companyMembers: number;
  programs: ProgramRow[];
  companies: CompanyRow[];
}

interface AppRow {
  id: number;
  programTitle: string;
  applicantName: string;
  status: string;
  appliedAt: string;
}

type Preset = "all" | "thisYear" | "lastYear" | "custom";
const year = new Date().getFullYear();
const PRESETS: { key: Preset; label: string }[] = [
  { key: "all", label: "전체 기간" },
  { key: "thisYear", label: `${year}년` },
  { key: "lastYear", label: `${year - 1}년` },
  { key: "custom", label: "직접 지정" },
];

const KIND: Record<string, string> = { RESIDENT: "입주기업", GRADUATED: "졸업기업" };

const COMPANY_COLS: { key: keyof CompanyRow; label: string; num?: boolean }[] = [
  { key: "name", label: "기업" },
  { key: "kind", label: "구분" },
  { key: "members", label: "회원", num: true },
  { key: "programs", label: "신청 프로그램", num: true },
  { key: "applied", label: "신청", num: true },
  { key: "approved", label: "승인", num: true },
  { key: "attended", label: "참석", num: true },
  { key: "completed", label: "수료", num: true },
  { key: "noShow", label: "불참", num: true },
  { key: "canceled", label: "취소", num: true },
  { key: "eventsAttending", label: "센터 일정 참석 응답", num: true },
];

const PROGRAM_COLS: { key: keyof ProgramRow; label: string; num?: boolean }[] = [
  { key: "title", label: "프로그램" },
  { key: "startDate", label: "운영 기간" },
  { key: "capacity", label: "정원", num: true },
  { key: "applied", label: "신청", num: true },
  { key: "pending", label: "검토 중", num: true },
  { key: "approved", label: "승인", num: true },
  { key: "attended", label: "참석", num: true },
  { key: "completed", label: "수료", num: true },
  { key: "noShow", label: "불참", num: true },
  { key: "rejected", label: "반려", num: true },
  { key: "canceled", label: "취소", num: true },
];

function useSort<T>(initial: keyof T) {
  const [sort, setSort] = useState<{ key: keyof T; desc: boolean }>({ key: initial, desc: true });
  const toggle = (key: keyof T) => setSort((s) => ({ key, desc: s.key === key ? !s.desc : true }));
  const apply = (rows: T[]) =>
    [...rows].sort((a, b) => {
      const x = a[sort.key] as unknown;
      const y = b[sort.key] as unknown;
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""), "ko");
      return sort.desc ? -c : c;
    });
  return { sort, toggle, apply };
}

const period = (p: { startDate: string | null; endDate: string | null }) =>
  p.startDate ? (p.endDate && p.endDate !== p.startDate ? `${p.startDate} ~ ${p.endDate}` : p.startDate) : "";

export function StatsDashboard() {
  const [preset, setPreset] = useState<Preset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<CompanyRow | null>(null);
  const [pickedApps, setPickedApps] = useState<AppRow[] | null>(null);

  const range = useMemo(() => {
    if (preset === "thisYear") return { from: `${year}-01-01`, to: `${year}-12-31` };
    if (preset === "lastYear") return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
    if (preset === "custom") return { from, to };
    return { from: "", to: "" };
  }, [preset, from, to]);
  const rangeLabel = range.from || range.to ? `${range.from || "처음"} ~ ${range.to || "오늘"}` : "전체 기간";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ ...(range.from ? { from: range.from } : {}), ...(range.to ? { to: range.to } : {}) });
      const res = await fetch(`/api/admin/stats?${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
    } catch {
      setError("현황을 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  // 기업을 고르면 그 기업의 신청 내역
  useEffect(() => {
    setPickedApps(null);
    if (!picked?.companyId) return;
    fetch(`/api/applications?companyId=${picked.companyId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => setPickedApps(Array.isArray(list) ? list : []))
      .catch(() => setPickedApps([]));
  }, [picked]);

  const cSort = useSort<CompanyRow>("applied");
  const pSort = useSort<ProgramRow>("applied");
  const companies = data ? cSort.apply(data.companies) : [];
  const programs = data ? pSort.apply(data.programs) : [];

  const exportCompanies = () =>
    downloadCsv(
      `기업별_신청누계_${stamp()}`,
      ["기간", ...COMPANY_COLS.map((c) => c.label), "공개 여부"],
      companies.map((r) => [
        rangeLabel,
        r.name,
        r.kind ? KIND[r.kind] ?? r.kind : "기업 카드 없음",
        r.members,
        r.programs,
        r.applied,
        r.approved,
        r.attended,
        r.completed,
        r.noShow,
        r.canceled,
        r.eventsAttending,
        r.published === null ? "" : r.published ? "공개" : "비공개",
      ])
    );

  const exportPrograms = () =>
    downloadCsv(
      `프로그램별_신청현황_${stamp()}`,
      ["기간", ...PROGRAM_COLS.map((c) => c.label)],
      programs.map((r) => [
        rangeLabel,
        r.deleted ? `${r.title} (삭제된 프로그램)` : r.title,
        period(r),
        r.capacity ?? "",
        r.applied,
        r.pending,
        r.approved,
        r.attended,
        r.completed,
        r.noShow,
        r.rejected,
        r.canceled,
      ])
    );

  const head = <T,>(cols: { key: keyof T; label: string; num?: boolean }[], s: ReturnType<typeof useSort<T>>) => (
    <thead>
      <tr>
        {cols.map((c) => (
          <th key={String(c.key)} className={c.num ? "is-num" : undefined} aria-sort={s.sort.key === c.key ? (s.sort.desc ? "descending" : "ascending") : undefined}>
            <button type="button" onClick={() => s.toggle(c.key)}>
              {c.label}
              {s.sort.key === c.key ? (s.sort.desc ? " ▼" : " ▲") : ""}
            </button>
          </th>
        ))}
      </tr>
    </thead>
  );

  return (
    <div className="sb-admin-stack">
      <div className="sb-admin-row">
        <div>
          <h2 style={{ font: "900 1.4rem var(--f-display)", letterSpacing: "-.03em" }}>현황·누계</h2>
          <p className="sb-muted" style={{ fontSize: ".9rem", marginTop: 4 }}>
            기업별·프로그램별 신청 누계예요. 신청일 기준으로 기간을 고를 수 있고, 표는 엑셀 파일로 내려받을 수 있어요.
          </p>
        </div>
        <button type="button" className="sb-btn" onClick={load} disabled={loading}>
          {loading ? "불러오는 중…" : "새로고침"}
        </button>
      </div>

      <div className="sb-admin-tools">
        <nav className="sb-filter" aria-label="기간" style={{ marginBottom: 0 }}>
          {PRESETS.map((p) => (
            <a
              key={p.key}
              href={`#${p.key}`}
              aria-current={preset === p.key ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setPreset(p.key);
              }}
            >
              {p.label}
            </a>
          ))}
        </nav>
        {preset === "custom" && (
          <>
            <div className="sb-field">
              <label htmlFor="st-from">시작일</label>
              <input id="st-from" type="date" className="sb-input" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="sb-field">
              <label htmlFor="st-to">종료일</label>
              <input id="st-to" type="date" className="sb-input" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </>
        )}
      </div>

      {error ? (
        <div className="sb-empty">
          <b>{error}</b>
          <button type="button" className="sb-btn" onClick={load} style={{ marginTop: 10 }}>
            다시 시도
          </button>
        </div>
      ) : !data ? (
        <p className="sb-muted">불러오는 중…</p>
      ) : (
        <>
          <dl className="sb-kpis" aria-label={`${rangeLabel} 요약`}>
            {[
              ["회원 (관리자 제외)", data.members],
              ["기업 회원", data.companyMembers],
              ["신청", data.totals.applied],
              ["검토 중", data.totals.pending],
              ["승인", data.totals.approved],
              ["참석", data.totals.attended],
              ["수료", data.totals.completed],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          <section className="sb-admin-stack" aria-labelledby="st-companies">
            <div className="sb-admin-row">
              <h3 id="st-companies">기업별 누계 <span className="sb-muted" style={{ fontWeight: 500, fontSize: ".85rem" }}>· {rangeLabel}</span></h3>
              <button type="button" className="sb-btn" onClick={exportCompanies} disabled={companies.length === 0}>
                엑셀로 내려받기
              </button>
            </div>
            {companies.length === 0 ? (
              <p className="sb-empty">
                <b>아직 기업이 없어요</b>
              </p>
            ) : (
              <div className="sb-table-wrap">
                <table className="sb-table">
                  {head(COMPANY_COLS, cSort)}
                  <tbody>
                    {companies.map((r) => (
                      <tr
                        key={r.key}
                        className={r.companyId ? "is-click" : undefined}
                        aria-selected={picked?.key === r.key}
                        onClick={() => r.companyId && setPicked(picked?.key === r.key ? null : r)}
                        tabIndex={r.companyId ? 0 : undefined}
                        onKeyDown={(e) => {
                          if (r.companyId && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            setPicked(picked?.key === r.key ? null : r);
                          }
                        }}
                      >
                        <td>
                          <b>{r.name}</b>
                          {r.published === false && <span className="is-muted"> · 비공개</span>}
                        </td>
                        <td className={r.kind ? undefined : "is-muted"}>{r.kind ? KIND[r.kind] ?? r.kind : "카드 없음"}</td>
                        <td className="is-num">{r.members}</td>
                        <td className="is-num">{r.programs}</td>
                        <td className="is-num">{r.applied}</td>
                        <td className="is-num">{r.approved}</td>
                        <td className="is-num">{r.attended}</td>
                        <td className="is-num">{r.completed}</td>
                        <td className="is-num">{r.noShow}</td>
                        <td className="is-num">{r.canceled}</td>
                        <td className="is-num">{r.eventsAttending}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="sb-muted" style={{ fontSize: ".8rem" }}>
              신청 당시 소속 기업으로 셉니다. 회원이 기업을 옮기거나 탈퇴해도 지난 기록은 그대로 남아요. 기업 줄을 누르면 그 기업의 신청 내역이 아래에 보여요.
            </p>

            {picked && (
              <div className="sb-panel" aria-live="polite">
                <h2 style={{ fontSize: "1rem" }}>{picked.name} 신청 내역 (전체 기간)</h2>
                {pickedApps === null ? (
                  <p className="sb-muted">불러오는 중…</p>
                ) : pickedApps.length === 0 ? (
                  <p className="sb-muted">신청 내역이 없어요.</p>
                ) : (
                  <div className="sb-table-wrap">
                    <table className="sb-table">
                      <thead>
                        <tr>
                          <th>신청일</th>
                          <th>프로그램</th>
                          <th>신청자</th>
                          <th>상태</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pickedApps.map((a) => (
                          <tr key={a.id}>
                            <td>{new Date(a.appliedAt).toLocaleDateString("ko-KR")}</td>
                            <td>{a.programTitle}</td>
                            <td>{a.applicantName}</td>
                            <td>
                              <span className={`sb-status ${isApplicationStatus(a.status) ? APPLICATION_STATUS[a.status].tone : ""}`}>
                                {isApplicationStatus(a.status) ? APPLICATION_STATUS[a.status].label : a.status}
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
          </section>

          <section className="sb-admin-stack" aria-labelledby="st-programs">
            <div className="sb-admin-row">
              <h3 id="st-programs">프로그램별 신청 현황 <span className="sb-muted" style={{ fontWeight: 500, fontSize: ".85rem" }}>· {rangeLabel}</span></h3>
              <button type="button" className="sb-btn" onClick={exportPrograms} disabled={programs.length === 0}>
                엑셀로 내려받기
              </button>
            </div>
            {programs.length === 0 ? (
              <p className="sb-empty">
                <b>등록된 프로그램이 없어요</b>
              </p>
            ) : (
              <div className="sb-table-wrap">
                <table className="sb-table">
                  {head(PROGRAM_COLS, pSort)}
                  <tbody>
                    {programs.map((r) => (
                      <tr key={r.deleted ? `t:${r.title}` : r.id}>
                        <td>
                          <b>{r.title}</b>
                          {r.deleted && <span className="is-muted"> · 삭제된 프로그램</span>}
                        </td>
                        <td className="is-muted">{period(r)}</td>
                        <td className="is-num">{r.capacity ?? "—"}</td>
                        <td className="is-num">{r.applied}</td>
                        <td className="is-num">{r.pending}</td>
                        <td className="is-num">
                          {r.approved}
                          {r.capacity ? <span className="is-muted"> / {r.capacity}</span> : null}
                        </td>
                        <td className="is-num">{r.attended}</td>
                        <td className="is-num">{r.completed}</td>
                        <td className="is-num">{r.noShow}</td>
                        <td className="is-num">{r.rejected}</td>
                        <td className="is-num">{r.canceled}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>합계</td>
                      <td />
                      <td />
                      <td className="is-num">{data.totals.applied}</td>
                      <td className="is-num">{data.totals.pending}</td>
                      <td className="is-num">{data.totals.approved}</td>
                      <td className="is-num">{data.totals.attended}</td>
                      <td className="is-num">{data.totals.completed}</td>
                      <td className="is-num">{data.totals.noShow}</td>
                      <td className="is-num">{data.totals.rejected}</td>
                      <td className="is-num">{data.totals.canceled}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
