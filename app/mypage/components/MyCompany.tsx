"use client";

// 마이페이지 — 우리 기업 (입주·졸업기업 회원 전용)
// 공개 화면 "입주·졸업기업"에 나오는 우리 회사 카드를 직접 고친다. 이름·구분·공개 여부는 센터(관리자)가 관리.
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { uploadFile } from "@/app/admin/components/upload";

interface Company {
  id: number;
  name: string;
  tag: string;
  desc: string;
  detailedDesc: string | null;
  year: string | null;
  achievements: string[];
  website: string | null;
  logo: string | null;
  images: string[];
  kind: "RESIDENT" | "GRADUATED";
  published: boolean;
}

export function MyCompany() {
  const [company, setCompany] = useState<Company | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none" | "error">("loading");
  const [form, setForm] = useState({ tag: "", desc: "", detailedDesc: "", website: "", logo: "", achievements: [] as string[], images: [] as string[] });
  const [newAchievement, setNewAchievement] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ tone: "is-ok" | "is-danger"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/my-company", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.status === 404 && data.code === "NO_COMPANY") return setState("none");
        if (!res.ok) return setState("error");
        setCompany(data);
        setForm({
          tag: data.tag ?? "",
          desc: data.desc ?? "",
          detailedDesc: data.detailedDesc ?? "",
          website: data.website ?? "",
          logo: data.logo ?? "",
          achievements: data.achievements ?? [],
          images: data.images ?? [],
        });
        setState("ready");
      })
      .catch(() => setState("error"));
  }, []);

  const upload = async (file: File | undefined, kind: "logo" | "image") => {
    if (!file) return;
    setUploading(true);
    setNotice(null);
    try {
      const { url } = await uploadFile(file, "companies");
      setForm((f) => (kind === "logo" ? { ...f, logo: url } : { ...f, images: [...f.images, url].slice(0, 12) }));
      setNotice({ tone: "is-ok", text: "사진을 올렸어요. 아래 '저장하기'를 눌러야 카드에 반영돼요." });
    } catch (e) {
      setNotice({ tone: "is-danger", text: e instanceof Error ? e.message : "사진을 올리지 못했어요." });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/my-company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ tone: "is-danger", text: data.error || "저장하지 못했어요." });
        return;
      }
      setCompany(data);
      setNotice({
        tone: "is-ok",
        text: data.published ? "저장했어요. 공개 화면의 기업 카드에 바로 반영됐어요." : "저장했어요. 센터에서 확인 후 공개하면 공개 화면에 나타나요.",
      });
    } catch {
      setNotice({ tone: "is-danger", text: "저장하지 못했어요. 인터넷 연결을 확인해 주세요." });
    } finally {
      setSaving(false);
    }
  };

  if (state === "loading") return <p className="sb-muted">불러오는 중…</p>;
  if (state === "error") return <p className="sb-alert is-danger">기업 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>;
  if (state === "none" || !company)
    return (
      <div className="sb-empty">
        <b>아직 연결된 기업 카드가 없어요</b>
        <p>센터에서 기업 카드를 연결하면 여기에서 우리 회사 소개를 직접 고칠 수 있어요. 센터(02-941-7257)로 연결을 요청해 주세요.</p>
      </div>
    );

  return (
    <form className="sb-form" onSubmit={save} style={{ gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div>
          <h3 className="text-lg font-bold text-ink">우리 기업 · {company.name}</h3>
          <p className="mt-2 text-sm text-muted">공개 화면의 &quot;입주·졸업기업&quot;에 나오는 우리 회사 소개를 직접 고칠 수 있어요.</p>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span className="sb-status is-info">{company.kind === "GRADUATED" ? "졸업기업" : "입주기업"}</span>
          <span className={`sb-status ${company.published ? "is-ok" : "is-warn"}`}>{company.published ? "공개 중" : "비공개 (센터 확인 후 공개)"}</span>
        </div>
      </div>

      {company.published && (
        <Link className="sb-btn" href={`/companies/${company.id}`} target="_blank" style={{ alignSelf: "flex-start" }}>
          공개 화면에서 보기 ↗
        </Link>
      )}

      <div className="sb-field">
        <label htmlFor="mc-tag">분야</label>
        <input id="mc-tag" className="sb-input" value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} maxLength={40} placeholder="예: 제조·기술, 서비스·플랫폼" required />
      </div>
      <div className="sb-field">
        <label htmlFor="mc-desc">한 줄 소개</label>
        <textarea id="mc-desc" className="sb-textarea" style={{ minHeight: 80 }} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} maxLength={300} required />
        <span className="sb-help">목록 카드에 보이는 짧은 소개예요. ({form.desc.length}/300자)</span>
      </div>
      <div className="sb-field">
        <label htmlFor="mc-detail">상세 소개</label>
        <textarea id="mc-detail" className="sb-textarea" style={{ minHeight: 160 }} value={form.detailedDesc} onChange={(e) => setForm({ ...form, detailedDesc: e.target.value })} maxLength={5000} placeholder="창업 계기, 제품·서비스, 센터에서 받은 지원, 앞으로의 계획 등을 적어 주세요. 빈 줄로 문단을 나눌 수 있어요." />
      </div>

      <div className="sb-field">
        <span className="sb-lab">주요 성과</span>
        {form.achievements.length > 0 && (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
            {form.achievements.map((a, i) => (
              <li key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ flex: 1 }}>· {a}</span>
                <button type="button" className="sb-btn" style={{ height: 34 }} onClick={() => setForm({ ...form, achievements: form.achievements.filter((_, j) => j !== i) })} aria-label={`성과 "${a}" 빼기`}>
                  빼기
                </button>
              </li>
            ))}
          </ul>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="sb-input"
            aria-label="새 성과"
            value={newAchievement}
            onChange={(e) => setNewAchievement(e.target.value)}
            maxLength={200}
            placeholder="예: 2025 중소벤처기업부 R&D 과제 선정"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (newAchievement.trim()) {
                  setForm({ ...form, achievements: [...form.achievements, newAchievement.trim()].slice(0, 20) });
                  setNewAchievement("");
                }
              }
            }}
          />
          <button
            type="button"
            className="sb-btn"
            onClick={() => {
              if (!newAchievement.trim()) return;
              setForm({ ...form, achievements: [...form.achievements, newAchievement.trim()].slice(0, 20) });
              setNewAchievement("");
            }}
          >
            추가
          </button>
        </div>
      </div>

      <div className="sb-field">
        <label htmlFor="mc-web">홈페이지</label>
        <input id="mc-web" className="sb-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} maxLength={200} placeholder="www.company.com" />
      </div>

      <div className="sb-field">
        <span className="sb-lab">로고</span>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {form.logo && <img src={form.logo} alt="현재 로고" style={{ width: 96, height: 96, objectFit: "contain", background: "#fff", borderRadius: 12, border: "1px solid var(--line)" }} />}
          <label className="sb-btn" style={{ cursor: "pointer" }}>
            {uploading ? "올리는 중…" : form.logo ? "로고 바꾸기" : "로고 올리기"}
            <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden disabled={uploading} onChange={(e) => upload(e.target.files?.[0], "logo")} />
          </label>
          {form.logo && (
            <button type="button" className="sb-btn" onClick={() => setForm({ ...form, logo: "" })}>
              로고 빼기
            </button>
          )}
        </div>
      </div>

      <div className="sb-field">
        <span className="sb-lab">사진 (최대 12장)</span>
        {form.images.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 8 }}>
            {form.images.map((src, i) => (
              <div key={src} style={{ position: "relative" }}>
                <img src={src} alt={`사진 ${i + 1}`} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 10 }} />
                <button type="button" className="sb-btn" style={{ position: "absolute", top: 6, right: 6, height: 30, padding: "0 10px" }} onClick={() => setForm({ ...form, images: form.images.filter((_, j) => j !== i) })} aria-label={`사진 ${i + 1} 빼기`}>
                  빼기
                </button>
              </div>
            ))}
          </div>
        )}
        <label className="sb-btn" style={{ cursor: "pointer", alignSelf: "flex-start" }}>
          {uploading ? "올리는 중…" : "사진 추가"}
          <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden disabled={uploading || form.images.length >= 12} onChange={(e) => upload(e.target.files?.[0], "image")} />
        </label>
        <span className="sb-help">jpg·png·gif·webp, 장당 10MB까지</span>
      </div>

      <p role="status" aria-live="polite">
        {notice && (
          <span className={`sb-alert ${notice.tone}`} style={{ display: "block" }}>
            {notice.text}
          </span>
        )}
      </p>

      <div>
        <button type="submit" className="sb-btn is-primary" disabled={saving || uploading}>
          {saving ? "저장하는 중…" : "저장하기"}
        </button>
      </div>
      <p className="sb-help">기업 이름, 입주·졸업 구분, 공개 여부를 바꾸려면 센터로 연락해 주세요.</p>
    </form>
  );
}
