"use client";

import { useState, useEffect } from "react";
import { uploadFile } from "./upload";

interface Company {
  id: number;
  name: string;
  tag: string;
  desc: string;
  detailedDesc: string | null;
  year: string | null;
  achievements: string[] | null;
  website: string | null;
  logo: string | null;
  images: string[] | null;
  kind?: "RESIDENT" | "GRADUATED";
  published?: boolean;
  members?: { id: number; name: string; email: string; role: string }[];
  createdAt: string;
  updatedAt: string;
}

export function CompanyManager() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    tag: "",
    desc: "",
    detailedDesc: "",
    year: "",
    achievements: "",
    website: "",
    logo: "",
    images: [] as string[],
    kind: "RESIDENT" as "RESIDENT" | "GRADUATED",
    published: true,
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const res = await fetch("/api/companies");
      const data = await res.json();
      setCompanies(data);
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File, type: "logo" | "image") => {
    try {
      setUploading(true);
      // Supabase Storage로 직접 업로드 (app/admin/components/upload.ts)
      const data = await uploadFile(file, "companies");

      if (type === "logo") {
        setFormData(prev => ({
          ...prev,
          logo: data.url,
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, data.url],
        }));
      }
    } catch (error) {
      console.error("File upload error:", error);
      alert(error instanceof Error ? error.message : "파일 업로드에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  };

  const removeLogo = () => {
    setFormData(prev => ({
      ...prev,
      logo: "",
    }));
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.tag.trim() || !formData.desc.trim()) return;

    const payload = {
      ...formData,
      achievements: formData.achievements
        ? formData.achievements.split("\n").filter((a) => a.trim())
        : [],
      logo: formData.logo || null,
      images: formData.images.length > 0 ? formData.images : null,
    };

    try {
      const res = editingId
        ? await fetch(`/api/companies/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/companies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "저장하지 못했어요. 입력 내용을 확인해 주세요.");
        return;
      }

      setFormData({
        name: "",
        tag: "",
        desc: "",
        detailedDesc: "",
        year: "",
        achievements: "",
        website: "",
        logo: "",
        images: [],
        kind: "RESIDENT",
        published: true,
      });
      setIsAdding(false);
      setEditingId(null);
      fetchCompanies();
    } catch (error) {
      console.error("Failed to save", error);
    }
  };

  const togglePublished = async (company: Company) => {
    const next = company.published === false;
    if (!confirm(next ? `"${company.name}" 카드를 공개 화면에 보이게 할까요?` : `"${company.name}" 카드를 공개 화면에서 숨길까요?`)) return;
    const res = await fetch(`/api/companies/${company.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: next }),
    });
    if (!res.ok) {
      alert("바꾸지 못했어요.");
      return;
    }
    fetchCompanies();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;

    try {
      await fetch(`/api/companies/${id}`, { method: "DELETE" });
      fetchCompanies();
    } catch (error) {
      console.error("Failed to delete", error);
    }
  };

  const startEdit = (company: Company) => {
    setEditingId(company.id);
    setFormData({
      name: company.name,
      tag: company.tag,
      desc: company.desc,
      detailedDesc: company.detailedDesc || "",
      year: company.year || "",
      achievements: company.achievements ? company.achievements.join("\n") : "",
      website: company.website || "",
      logo: company.logo || "",
      images: company.images || [],
      kind: company.kind || "RESIDENT",
      published: company.published ?? true,
    });
    setIsAdding(true);
  };

  const cancelEdit = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      name: "",
      tag: "",
      desc: "",
      detailedDesc: "",
      year: "",
      achievements: "",
      website: "",
      logo: "",
      images: [],
      kind: "RESIDENT",
      published: true,
    });
  };

  if (isLoading) {
    return <div className="text-center text-muted">로딩 중...</div>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">입주기업 목록</h2>
        <button
          onClick={() => setIsAdding(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink transition-colors hover:opacity-90"
        >
          + 입주기업 추가
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 rounded-lg bg-ink-tint p-4">
          <div className="mb-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                기업명
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="기업명"
                required
              />
            </div>

            <div>
              <label htmlFor="company-kind" className="mb-2 block text-sm font-medium text-ink">
                구분
              </label>
              <select
                id="company-kind"
                value={formData.kind}
                onChange={(e) => setFormData({ ...formData, kind: e.target.value as "RESIDENT" | "GRADUATED" })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink focus:border-accent focus:outline-none"
              >
                <option value="RESIDENT">입주기업</option>
                <option value="GRADUATED">졸업기업</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={formData.published}
                  onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                />
                공개 화면(입주·졸업기업 목록)에 보이기
              </label>
              <p className="mt-1 text-xs text-muted">기업 회원 승인으로 새로 만든 카드는 비공개로 시작해요. 소개가 채워지면 체크해서 공개하세요.</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                태그
              </label>
              <input
                type="text"
                value={formData.tag}
                onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="예: 제조·기술"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                연도
              </label>
              <input
                type="text"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="예: 2024년 입주"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                웹사이트
              </label>
              <input
                type="text"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="www.company.com"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              간단 설명
            </label>
            <textarea
              value={formData.desc}
              onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="기업에 대한 간단한 설명"
              rows={2}
              required
            />
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              상세 설명
            </label>
            <textarea
              value={formData.detailedDesc}
              onChange={(e) => setFormData({ ...formData, detailedDesc: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="기업에 대한 상세한 설명"
              rows={4}
            />
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              주요 성과 (한 줄에 하나씩)
            </label>
            <textarea
              value={formData.achievements}
              onChange={(e) => setFormData({ ...formData, achievements: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="성과 1&#10;성과 2&#10;성과 3"
              rows={4}
            />
          </div>

          {/* 로고 업로드 섹션 */}
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              로고 이미지
            </label>
            <div className="space-y-3">
              <div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleFileUpload(file, "logo");
                      e.target.value = "";
                    }
                  }}
                  className="hidden"
                  id="logo-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="logo-upload"
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm text-ink transition-colors hover:bg-ink-tint ${
                    uploading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {uploading ? "업로드 중..." : "로고 선택"}
                </label>
              </div>

              {/* 로고 미리보기 */}
              {formData.logo && (
                <div className="group relative inline-block aspect-square w-32 overflow-hidden rounded-lg border border-line">
                  <img
                    src={formData.logo}
                    alt="로고 미리보기"
                    className="h-full w-full object-contain bg-surface"
                  />
                  <button
                    type="button"
                    onClick={removeLogo}
                    className="absolute right-1 top-1 rounded-full bg-danger p-1 text-surface opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 이미지 업로드 섹션 */}
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              추가 이미지
            </label>
            <div className="space-y-3">
              <div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleFileUpload(file, "image");
                      e.target.value = "";
                    }
                  }}
                  className="hidden"
                  id="image-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="image-upload"
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm text-ink transition-colors hover:bg-ink-tint ${
                    uploading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {uploading ? "업로드 중..." : "이미지 선택"}
                </label>
              </div>

              {/* 이미지 미리보기 */}
              {formData.images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {formData.images.map((image, index) => (
                    <div key={index} className="group relative aspect-square overflow-hidden rounded-lg border border-line">
                      <img
                        src={image}
                        alt={`미리보기 ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute right-1 top-1 rounded-full bg-danger p-1 text-surface opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:opacity-90"
              disabled={uploading}
            >
              {editingId ? "수정" : "추가"}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-lg bg-ink-tint px-4 py-2 text-sm font-medium text-ink hover:bg-ink-tint"
            >
              취소
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {companies.map((company) => (
          <div
            key={company.id}
            className="rounded-lg bg-surface p-4 transition-colors hover:bg-ink-tint"
          >
            <div className="mb-2 flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-ink">{company.name}</h3>
                <span className="text-xs text-accent">{company.tag}</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs text-accent">
                    {company.kind === "GRADUATED" ? "졸업기업" : "입주기업"}
                  </span>
                  {company.published === false && (
                    <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs text-warn">비공개</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => togglePublished(company)}
                className="rounded-lg border border-line px-3 py-1 text-xs text-ink hover:bg-ink-tint"
              >
                {company.published === false ? "공개하기" : "숨기기"}
              </button>
            </div>
            {company.members && company.members.length > 0 && (
              <p className="mb-2 text-xs text-muted">
                연결된 기업 회원: {company.members.map((m) => m.name).join(", ")}
              </p>
            )}
            <p className="mb-2 text-sm text-ink">{company.desc}</p>
            {company.year && (
              <p className="mb-2 text-xs text-muted">{company.year}</p>
            )}
            {company.achievements && company.achievements.length > 0 && (
              <div className="mb-2">
                <p className="mb-1 text-xs font-medium text-muted">주요 성과:</p>
                <ul className="list-inside list-disc text-xs text-ink">
                  {company.achievements.slice(0, 2).map((achievement, idx) => (
                    <li key={idx}>{achievement}</li>
                  ))}
                  {company.achievements.length > 2 && (
                    <li className="text-muted">
                      외 {company.achievements.length - 2}건
                    </li>
                  )}
                </ul>
              </div>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => startEdit(company)}
                className="rounded-lg bg-warn-bg px-3 py-1 text-sm text-warn hover:bg-warn-bg"
              >
                수정
              </button>
              <button
                onClick={() => handleDelete(company.id)}
                className="rounded-lg bg-danger-bg px-3 py-1 text-sm text-danger hover:bg-danger-bg"
              >
                삭제
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
