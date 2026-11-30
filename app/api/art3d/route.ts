// 카드 그림 3D 촬영 도구 (개발 서버 전용, 배포 사이트에서는 404)
// GET  /api/art3d?kind=residency&mode=day  → art3d/render.html 장면 열기
// POST /api/art3d {name, dataUrl}          → public/art/{name}.webp 로 저장
import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import { devOnly } from "@/lib/guards";

const NAME = /^(residency|recruitment|education|ai|network|commercialization|mentoring|city)-(day|lit|night)$/;

export async function GET() {
  const blocked = devOnly();
  if (blocked) return blocked;
  const html = await readFile(path.join(process.cwd(), "art3d", "render.html"), "utf8");
  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function POST(request: NextRequest) {
  const blocked = devOnly();
  if (blocked) return blocked;
  const { name, dataUrl } = await request.json();
  if (!NAME.test(String(name)) || !String(dataUrl).startsWith("data:image/png;base64,")) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  const png = Buffer.from(String(dataUrl).split(",")[1], "base64");
  const dir = path.join(process.cwd(), "public", "art");
  await mkdir(dir, { recursive: true });
  const { default: sharp } = await import("sharp"); // 개발 서버에서만 불러온다
  const webp = await sharp(png).resize({ width: String(name).startsWith("city-") ? 1600 : 900 }).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
  await writeFile(path.join(dir, `${name}.webp`), webp);
  return NextResponse.json({ ok: true, bytes: webp.length });
}
