// 관리자 화면 파일 올리기 — 서버에서 업로드 주소를 받아 Supabase Storage로 직접 올린다.
// 성공하면 공개 주소(url)를 돌려주고, 실패하면 사람이 읽을 수 있는 문장으로 Error를 던진다.

export const MAX_UPLOAD_MB = 10;

export async function uploadFile(file: File, type: "notices" | "companies" | "programs"): Promise<{ url: string; fileName: string }> {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`"${file.name}" 파일이 ${MAX_UPLOAD_MB}MB보다 커요.`);
  }

  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, fileName: file.name, size: file.size }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.uploadUrl) {
    throw new Error(data.error || `"${file.name}" 업로드를 준비하지 못했어요.`);
  }

  // Supabase 서명 업로드 형식 (storage-js uploadToSignedUrl 과 같음)
  const form = new FormData();
  form.append("cacheControl", "3600");
  form.append("", file);
  const put = await fetch(data.uploadUrl, { method: "PUT", headers: { "x-upsert": "false" }, body: form });
  if (!put.ok) {
    const detail = await put.json().catch(() => ({}));
    throw new Error(`"${file.name}"을(를) 저장소에 올리지 못했어요.${detail?.message ? ` (${detail.message})` : ""}`);
  }
  return { url: data.url as string, fileName: file.name };
}
