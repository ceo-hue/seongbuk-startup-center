"use client";

import { useState, useEffect } from "react";
import { noticeDay } from "@/lib/notices";
import {
  VISIBILITY_LABELS,
  VISIBILITY_COLORS,
  VISIBILITY_ICONS,
  type Visibility,
} from "@/lib/permissions";

interface Program {
  id: number;
  title: string;
  desc: string;
  gradient: string;
  visibility: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  capacity?: number;
  location?: string;
  instructor?: string;
  createdAt: string;
  updatedAt: string;
}

export function ProgramManager() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saveError, setSaveError] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    desc: "",
    gradient: "linear-gradient(145deg, #7AB8FF40, #FF8DB240)",
    visibility: "PUBLIC" as Visibility,
    category: "",
    startDate: "",
    endDate: "",
    capacity: undefined as number | undefined,
    location: "",
    instructor: "",
  });

  useEffect(() => {
    fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    try {
      const res = await fetch("/api/programs");
      const data = await res.json();
      setPrograms(data);
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.desc.trim()) return;

    const fields = new FormData(e.currentTarget);
    const enteredStart = String(fields.get("startDate") ?? "");
    const enteredEnd = String(fields.get("endDate") ?? "");
    const datesChanged = enteredStart !== (noticeDay(formData.startDate) ?? "")
      || enteredEnd !== (noticeDay(formData.endDate) ?? "");
    if (datesChanged && enteredEnd && (!enteredStart || enteredEnd < enteredStart)) {
      setSaveError("운영 시작일과 종료일을 순서에 맞게 입력해 주세요.");
      return;
    }

    setSaveError("");
    try {
      const response = await fetch(editingId ? `/api/programs/${editingId}` : "/api/programs", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          ...(datesChanged ? { startDate: enteredStart || null, endDate: enteredEnd || null } : {}),
        }),
      });
      if (!response.ok) {
        setSaveError("프로그램을 저장하지 못했어요.");
        return;
      }

      setFormData({
        title: "",
        desc: "",
        gradient: "linear-gradient(145deg, #7AB8FF40, #FF8DB240)",
        visibility: "PUBLIC",
        category: "",
        startDate: "",
        endDate: "",
        capacity: undefined,
        location: "",
        instructor: "",
      });
      setIsAdding(false);
      setEditingId(null);
      fetchPrograms();
    } catch (error) {
      console.error("Failed to save", error);
      setSaveError("프로그램을 저장하지 못했어요. 다시 시도해 주세요.");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;

    try {
      await fetch(`/api/programs/${id}`, { method: "DELETE" });
      fetchPrograms();
    } catch (error) {
      console.error("Failed to delete", error);
    }
  };

  const startEdit = (program: Program) => {
    setSaveError("");
    setEditingId(program.id);
    setFormData({
      title: program.title,
      desc: program.desc,
      gradient: program.gradient,
      visibility: program.visibility as Visibility,
      category: program.category || "",
      startDate: program.startDate ?? "",
      endDate: program.endDate ?? "",
      capacity: program.capacity,
      location: program.location || "",
      instructor: program.instructor || "",
    });
    setIsAdding(true);
  };

  const cancelEdit = () => {
    setSaveError("");
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      title: "",
      desc: "",
      gradient: "linear-gradient(145deg, #7AB8FF40, #FF8DB240)",
      visibility: "PUBLIC",
      category: "",
      startDate: "",
      endDate: "",
      capacity: undefined,
      location: "",
      instructor: "",
    });
  };

  if (isLoading) {
    return <div className="text-center text-muted">로딩 중...</div>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">프로그램 목록</h2>
        <button
          onClick={() => setIsAdding(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink transition-colors hover:opacity-90"
        >
          + 프로그램 추가
        </button>
      </div>

      {isAdding && (
        <form key={editingId ?? "new"} onSubmit={handleSubmit} className="mb-6 rounded-lg bg-ink-tint p-4">
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              프로그램 제목
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="프로그램 제목을 입력하세요"
              required
            />
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              프로그램 설명
            </label>
            <textarea
              value={formData.desc}
              onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="프로그램 설명을 입력하세요"
              rows={3}
              required
            />
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              그라디언트 (CSS)
            </label>
            <input
              type="text"
              value={formData.gradient}
              onChange={(e) => setFormData({ ...formData, gradient: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="linear-gradient(145deg, #7AB8FF40, #FF8DB240)"
              required
            />
            <div
              className="mt-2 h-16 rounded-lg"
              style={{ background: formData.gradient }}
            />
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              공개 범위 ⭐
            </label>
            <select
              value={formData.visibility}
              onChange={(e) => setFormData({ ...formData, visibility: e.target.value as Visibility })}
              className="w-full appearance-none rounded-lg border border-line bg-surface px-4 py-2 text-ink focus:border-accent focus:outline-none [&>option]:bg-surface [&>option]:text-ink"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                backgroundPosition: 'right 0.5rem center',
                backgroundRepeat: 'no-repeat',
                backgroundSize: '1.5em 1.5em',
                paddingRight: '2.5rem'
              }}
            >
              <option value="PUBLIC">🌐 전체 공개 (모든 사용자)</option>
              <option value="MEMBER_ONLY">🔒 정회원 전용 (입주/졸업기업만)</option>
              <option value="ADMIN_ONLY">⚙️ 관리자 전용</option>
            </select>
            <p className="mt-1 text-xs text-muted">
              {formData.visibility === "PUBLIC" && "모든 사용자가 볼 수 있습니다"}
              {formData.visibility === "MEMBER_ONLY" && "입주기업과 졸업기업만 볼 수 있습니다"}
              {formData.visibility === "ADMIN_ONLY" && "관리자만 볼 수 있습니다"}
            </p>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                카테고리
              </label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="예: 멘토링, 교육"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                정원
              </label>
              <input
                type="number"
                value={formData.capacity || ""}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value ? parseInt(e.target.value) : undefined })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="예: 20"
              />
            </div>
          </div>

          <fieldset className="mb-4 rounded-lg border border-line p-3">
            <legend className="px-1 text-sm font-medium text-ink">운영 일정</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm text-ink">
                <span className="mb-2 block">운영 시작일</span>
                <input name="startDate" type="date" defaultValue={noticeDay(formData.startDate) ?? ""}
                  className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink" />
              </label>
              <label className="block text-sm text-ink">
                <span className="mb-2 block">운영 종료일</span>
                <input name="endDate" type="date" defaultValue={noticeDay(formData.endDate) ?? ""}
                  className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink" />
              </label>
            </div>
            <p className="mt-2 text-xs text-muted">시작일만 입력하면 하루 일정으로 표시돼요.</p>
          </fieldset>

          {saveError && <p role="alert" className="mb-3 text-sm text-danger">{saveError}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:opacity-90"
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

      <div className="grid gap-4 md:grid-cols-2">
        {programs.map((program) => (
          <div
            key={program.id}
            className="rounded-lg bg-surface p-4 transition-colors hover:bg-ink-tint"
          >
            <div
              className="mb-3 h-20 rounded-lg"
              style={{ background: program.gradient }}
            />
            <div className="mb-2 flex items-center gap-2">
              <h3 className="font-semibold text-ink">{program.title}</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs ${VISIBILITY_COLORS[program.visibility as Visibility]}`}>
                {VISIBILITY_ICONS[program.visibility as Visibility]} {VISIBILITY_LABELS[program.visibility as Visibility]}
              </span>
            </div>
            <p className="mb-3 text-sm text-ink">{program.desc}</p>
            {program.category && (
              <p className="mb-1 text-xs text-muted">카테고리: {program.category}</p>
            )}
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                등록일: {new Date(program.createdAt).toLocaleDateString()}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => startEdit(program)}
                  className="rounded-lg bg-warn-bg px-3 py-1 text-sm text-warn hover:bg-warn-bg"
                >
                  수정
                </button>
                <button
                  onClick={() => handleDelete(program.id)}
                  className="rounded-lg bg-danger-bg px-3 py-1 text-sm text-danger hover:bg-danger-bg"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
