// 첫 화면 사진 — 중장년 창업가 이미지를 그라데이션으로 바탕에 녹인다.
// 지금 사진은 임시(Unsplash 무료 라이선스, 사진가 AMONWAT DUMKRUT): 무대에서 발표하는 중장년 — IR·데모데이 느낌.
// 센터의 실제 사진(입주 대표 발표, 교육 현장 등)이 생기면 public/brand/ 에 넣고 src 만 바꾸면 된다.
// 장식 사진이라 대체 글은 비워 둔다.
/* eslint-disable @next/next/no-img-element */
import React from "react";

export const HERO_PHOTO = {
  src: "https://images.unsplash.com/photo-1786290553084-ba8e8b824a73?auto=format&fit=crop&w=2000&q=75",
  credit: "AMONWAT DUMKRUT",
  creditUrl: "https://unsplash.com/photos/iJLvu4eJRFo",
};

export function HeroPhoto() {
  return (
    <div className="sb-hero-photo" aria-hidden="true">
      <img src={HERO_PHOTO.src} alt="" fetchPriority="high" decoding="async" />
      <span className="sb-hero-shade" />
      <a className="sb-hero-credit" href={HERO_PHOTO.creditUrl} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
        사진 {HERO_PHOTO.credit} · Unsplash
      </a>
    </div>
  );
}
