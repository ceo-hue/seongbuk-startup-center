"use client";

import { useState, useEffect } from "react";
import { uploadFile } from "./upload";
import { noticeDay, RECRUIT_CATEGORIES, seoulDay } from "@/lib/notices";

interface Notice {
  id: number;
  title: string;
  content: string;
  category: string;
  author: string;
  views: number;
  date: string;
  sourceUrl?: string | null;
  recruitmentStartDate?: string | null;
  recruitmentEndDate?: string | null;
  eventStartDate?: string | null;
  eventEndDate?: string | null;
  eventCompleted?: boolean;
  images?: string[];
  files?: string[];
  visibility?: string;
  createdAt: string;
  updatedAt: string;
}

const CATEGORIES = ["교육모집", "입주모집", "교육안내", "뉴스", "행사", "공지"];
const INPUT_CLASS = "w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink focus:border-accent focus:outline-none";

function emptyNotice() {
  return {
    title: "",
    content: "",
    category: "교육모집",
    author: "성북구 중장년 기술창업센터",
    date: seoulDay(),
    sourceUrl: "",
    recruitmentStartDate: "",
    recruitmentEndDate: "",
    eventStartDate: "",
    eventEndDate: "",
    eventCompleted: false,
    images: [] as string[],
    files: [] as string[],
    visibility: "PUBLIC",
  };
}

export function NoticeManager() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(emptyNotice);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const isRecruit = RECRUIT_CATEGORIES.includes(formData.category);

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    try {
      const res = await fetch("/api/notices");
      if (!res.ok) throw new Error("소식을 불러오지 못했습니다.");
      const data = await res.json();
      setNotices(data);
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File, type: "image" | "file") => {
    try {
      setUploading(true);
      // Supabase Storage로 직접 업로드 (app/admin/components/upload.ts)
      const data = await uploadFile(file, "notices");

      if (type === "image") {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, data.url],
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          files: [...prev.files, data.url],
        }));
      }
    } catch (error) {
      console.error("File upload error:", error);
      alert(error instanceof Error ? error.message : "파일 업로드에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const removeFile = (index: number) => {
    setFormData(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading || !formData.title.trim() || !formData.content.trim()) return;

    const fields = new FormData(e.currentTarget as HTMLFormElement);
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch(editingId ? `/api/notices/${editingId}` : "/api/notices", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          date: fields.get("date"),
          recruitmentStartDate: fields.get("recruitmentStartDate"),
          recruitmentEndDate: fields.get("recruitmentEndDate"),
          eventStartDate: fields.get("eventStartDate"),
          eventEndDate: fields.get("eventEndDate"),
          eventCompleted: fields.has("eventCompleted"),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setSaveError(res.status === 409 ? "이 원문 주소로 등록된 소식이 있어요." : data?.error?.message ?? "소식을 저장하지 못했어요.");
        return;
      }

      setFormData(emptyNotice());
      setIsAdding(false);
      setEditingId(null);
      fetchNotices();
    } catch (error) {
      console.error("Failed to save", error);
      setSaveError("소식을 저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;

    try {
      await fetch(`/api/notices/${id}`, { method: "DELETE" });
      fetchNotices();
    } catch (error) {
      console.error("Failed to delete", error);
    }
  };

  const startEdit = (notice: Notice) => {
    setSaveError("");
    setEditingId(notice.id);
    setFormData({
      title: notice.title,
      content: notice.content,
      category: notice.category,
      author: notice.author,
      date: noticeDay(notice.date) ?? "",
      sourceUrl: notice.sourceUrl ?? "",
      recruitmentStartDate: notice.recruitmentStartDate ?? "",
      recruitmentEndDate: notice.recruitmentEndDate ?? "",
      eventStartDate: notice.eventStartDate ?? "",
      eventEndDate: notice.eventEndDate ?? "",
      eventCompleted: notice.eventCompleted ?? false,
      images: notice.images || [],
      files: notice.files || [],
      visibility: notice.visibility || "PUBLIC",
    });
    setIsAdding(true);
  };

  const cancelEdit = () => {
    setIsAdding(false);
    setEditingId(null);
    setSaveError("");
    setFormData(emptyNotice());
  };

  if (isLoading) {
    return <div className="text-center text-muted">로딩 중...</div>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">센터 소식 목록</h2>
        <button
          onClick={() => setIsAdding(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink transition-colors hover:opacity-90"
        >
          + 소식 추가
        </button>
      </div>

      {isAdding && (
        <form key={editingId ?? "new"} onSubmit={handleSubmit} className="mb-6 rounded-lg bg-ink-tint p-4">
          <div className="mb-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="notice-title" className="mb-2 block text-sm font-medium text-ink">
                제목
              </label>
              <input
                id="notice-title"
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                placeholder="소식 제목"
                required
              />
            </div>

            <div>
              <label htmlFor="notice-category" className="mb-2 block text-sm font-medium text-ink">
                소식 분류
              </label>
              <select
                id="notice-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full appearance-none rounded-lg border border-line bg-surface px-4 py-2 text-ink focus:border-accent focus:outline-none [&>option]:bg-surface [&>option]:text-ink"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                  backgroundPosition: 'right 0.5rem center',
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '1.5em 1.5em',
                  paddingRight: '2.5rem'
                }}
              >
                {!CATEGORIES.includes(formData.category) && <option>{formData.category}</option>}
                {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="notice-visibility" className="mb-2 block text-sm font-medium text-ink">
                공개 범위
              </label>
              <select
                id="notice-visibility"
                value={formData.visibility}
                onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink focus:border-accent focus:outline-none"
              >
                <option value="PUBLIC">전체 공개</option>
                <option value="MEMBER_ONLY">회원 전용 (입주·졸업기업만)</option>
                <option value="ADMIN_ONLY">관리자만 (임시 저장용)</option>
              </select>
              <p className="mt-1 text-xs text-muted">
                {formData.visibility === "MEMBER_ONLY"
                  ? "입주·졸업기업 회원만 볼 수 있어요. 다른 방문자에게는 목록과 내용이 보이지 않아요."
                  : formData.visibility === "ADMIN_ONLY"
                  ? "관리자만 볼 수 있어요. 공개 전에 미리 써 둘 때 쓰세요."
                  : "누구나 볼 수 있어요."}
              </p>
            </div>

            <div>
              <label htmlFor="notice-author" className="mb-2 block text-sm font-medium text-ink">
                작성자 또는 출처
              </label>
              <input
                id="notice-author"
                type="text"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="notice-date" className="mb-2 block text-sm font-medium text-ink">
                게시일 (외부 자료는 원문 기준)
              </label>
              <input
                id="notice-date"
                name="date"
                type="date"
                defaultValue={formData.date}
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="notice-source" className="mb-2 block text-sm font-medium text-ink">원문 주소</label>
              <input id="notice-source" type="url" className={INPUT_CLASS} value={formData.sourceUrl}
                onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })} />
            </div>

            {isRecruit && (
              <>
                <div>
                  <label htmlFor="notice-start" className="mb-2 block text-sm font-medium text-ink">접수 시작일</label>
                  <input id="notice-start" name="recruitmentStartDate" type="date" className={INPUT_CLASS}
                    defaultValue={formData.recruitmentStartDate} />
                </div>
                <div>
                  <label htmlFor="notice-end" className="mb-2 block text-sm font-medium text-ink">접수 마감일</label>
                  <input id="notice-end" name="recruitmentEndDate" type="date" className={INPUT_CLASS}
                    defaultValue={formData.recruitmentEndDate} />
                </div>
              </>
            )}

            <fieldset className="rounded-lg border border-line p-3 md:col-span-2">
              <legend className="px-1 text-sm font-medium text-ink">행사 일정</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm text-ink">
                  <span className="mb-2 block">행사 시작일</span>
                  <input name="eventStartDate" type="date" className={INPUT_CLASS} defaultValue={formData.eventStartDate} />
                </label>
                <label className="block text-sm text-ink">
                  <span className="mb-2 block">행사 종료일</span>
                  <input name="eventEndDate" type="date" className={INPUT_CLASS} defaultValue={formData.eventEndDate} />
                </label>
              </div>
              <p className="mt-2 text-xs text-muted">시작일만 입력하면 하루 일정으로 표시돼요.</p>
              <label className="mt-3 flex items-center gap-2 text-sm text-ink">
                <input name="eventCompleted" type="checkbox" defaultChecked={formData.eventCompleted} />
                종료된 행사로 표시
              </label>
            </fieldset>
          </div>

          <div className="mb-4">
            <label htmlFor="notice-content" className="mb-2 block text-sm font-medium text-ink">
              내용
            </label>
            <textarea
              id="notice-content"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-ink placeholder-muted focus:border-accent focus:outline-none"
              placeholder="소식 내용을 입력하세요"
              rows={10}
              required
            />
          </div>

          {/* 이미지 업로드 섹션 */}
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              이미지 첨부
            </label>
            {formData.category === "뉴스" && (
              <p className="mb-2 text-xs text-muted">원문 주소를 입력하면 사진이 상세 페이지의 ‘원문 출처’ 카드에 표시돼요.</p>
            )}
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

          {/* 파일 업로드 섹션 */}
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-ink">
              파일 첨부
            </label>
            <div className="space-y-3">
              <div>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.hwp,.hwpx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleFileUpload(file, "file");
                      e.target.value = "";
                    }
                  }}
                  className="hidden"
                  id="file-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="file-upload"
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm text-ink transition-colors hover:bg-ink-tint ${
                    uploading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {uploading ? "업로드 중..." : "파일 선택"}
                </label>
                <p className="mt-1 text-xs text-muted">
                  지원 형식: PDF, DOC, DOCX, XLS, XLSX, HWP, HWPX (파일당 최대 10MB)
                </p>
              </div>

              {/* 파일 목록 */}
              {formData.files.length > 0 && (
                <div className="space-y-2">
                  {formData.files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-lg border border-line bg-surface p-3"
                    >
                      <div className="flex items-center gap-2">
                        <svg className="h-5 w-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        <span className="text-sm text-ink">
                          {file.split('/').pop()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-danger transition-colors hover:text-danger"
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {saveError && <p role="alert" className="mb-3 text-sm text-danger">{saveError}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:opacity-90"
              disabled={uploading || saving}
            >
              {saving ? "저장 중…" : editingId ? "수정" : "추가"}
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

      <div className="space-y-3">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className="rounded-lg bg-surface p-4 transition-colors hover:bg-ink-tint"
          >
            <div className="mb-2 flex items-start justify-between">
              <div className="flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs text-accent">
                    {notice.category}
                  </span>
                  <span className="text-xs text-muted">{notice.date}</span>
                  <span className="text-xs text-muted">조회 {notice.views}</span>
                  {notice.visibility === "MEMBER_ONLY" && <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs text-warn">회원 전용</span>}
                  {notice.visibility === "ADMIN_ONLY" && <span className="rounded-full bg-ink-tint px-2 py-0.5 text-xs text-muted">관리자만</span>}
                </div>
                <h3 className="mb-1 font-semibold text-ink">{notice.title}</h3>
                <p className="mb-2 line-clamp-2 text-sm text-ink">
                  {notice.content}
                </p>
                <p className="text-xs text-muted">작성자: {notice.author}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => startEdit(notice)}
                  className="rounded-lg bg-warn-bg px-3 py-1 text-sm text-warn hover:bg-warn-bg"
                >
                  수정
                </button>
                <button
                  onClick={() => handleDelete(notice.id)}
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
