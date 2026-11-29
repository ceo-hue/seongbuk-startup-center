// Supabase Storage (서버 전용) — 관리자 업로드 파일 저장소.
// 서비스 키(SUPABASE_SERVICE_ROLE_KEY)는 서버에서만 쓰고 브라우저로 보내지 않는다.
// 브라우저는 서버가 발급한 "한 번만 쓰는 업로드 주소"로 파일을 직접 올린다(Vercel 4.5MB 요청 제한 회피).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const UPLOAD_BUCKET = "uploads";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const UPLOAD_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".hwp": "application/x-hwp",
  ".hwpx": "application/haansofthwpx",
} as const;

export type UploadExt = keyof typeof UPLOAD_TYPES;
export const UPLOAD_FOLDERS = ["notices", "companies", "programs"] as const;

let client: SupabaseClient | null = null;

export function storageAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase Storage 설정(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)이 없습니다.");
  if (!client) client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

export function extOf(name: string): string {
  return (name.toLowerCase().match(/\.[^.]+$/)?.[0] ?? "") as string;
}

export function isImageExt(ext: string) {
  return [".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext);
}
