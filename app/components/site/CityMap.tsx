"use client";
// 홈 첫 화면의 "창업 도시" — 3D 도시 이미지(art3d/render.html, kind=city) 위에 건물별 링크.
// 건물에 마우스를 올리거나 키보드로 고르면 그 건물만 불이 켜진다(밝은 화면). 어두운 화면은 야경 한 장.
import Link from "next/link";
import { useState, type CSSProperties } from "react";

// 위치는 art3d/render.html 의 ANCHORS 를 촬영할 때 계산한 값(이미지 기준 %)
const SPOTS = [
  { id: "towers", label: "졸업 거리", hint: "졸업기업", href: "/companies?type=graduated", pin: [50, 11.8], glow: [50, 30, 23] },
  { id: "residency", label: "입주동", hint: "입주기업", href: "/companies", pin: [77.7, 49.7], glow: [78, 51, 15] },
  { id: "education", label: "교육관", hint: "지원 프로그램", href: "/programs", pin: [24.6, 55], glow: [25, 57, 15] },
  { id: "network", label: "네트워크 광장", hint: "센터 소개", href: "/about", pin: [50, 51.5], glow: [50, 53, 9] },
  { id: "recruitment", label: "발표 무대", hint: "소식·모집", href: "/news", pin: [56.1, 68.7], glow: [56, 72, 14] },
] as const;

export function CityMap() {
  const [active, setActive] = useState<string | null>(null);
  const spot = SPOTS.find((s) => s.id === active);
  const litStyle = {
    clipPath: spot ? `circle(${spot.glow[2]}% at ${spot.glow[0]}% ${spot.glow[1]}%)` : "circle(0% at 50% 50%)",
  } as CSSProperties;

  return (
    <figure className="sb-city" onPointerLeave={() => setActive(null)}>
      {/* eslint-disable @next/next/no-img-element */}
      <img className="sb-city-day" src="/art/city-day.webp" alt="" width={1600} height={1280} fetchPriority="high" />
      <img className="sb-city-lit" src="/art/city-lit.webp" alt="" width={1600} height={1280} style={litStyle} loading="lazy" decoding="async" />
      <img className="sb-city-night" src="/art/city-night.webp" alt="" width={1600} height={1280} loading="lazy" />
      {/* eslint-enable @next/next/no-img-element */}
      <nav className="sb-city-spots" aria-label="센터 둘러보기">
        {SPOTS.map((s) => (
          <Link
            key={s.id}
            href={s.href}
            className={`sb-city-spot${active === s.id ? " is-on" : ""}`}
            style={{ left: `${s.pin[0]}%`, top: `${s.pin[1]}%` } as CSSProperties}
            onPointerEnter={() => setActive(s.id)}
            onFocus={() => setActive(s.id)}
            onBlur={() => setActive(null)}
          >
            <i aria-hidden="true" />
            <span>
              <b>{s.label}</b>
              <small>{s.hint} →</small>
            </span>
          </Link>
        ))}
      </nav>
      <figcaption className="sb-muted">건물을 눌러 센터를 둘러보세요</figcaption>
    </figure>
  );
}
