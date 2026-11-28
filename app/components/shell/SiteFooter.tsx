import React from "react";
import Link from "next/link";
import { CENTER, EXTRA_NAV, MAIN_NAV } from "./nav-items";
import { Logo } from "./Logo";
import { GlassOrbs } from "@/app/components/fx/GlassOrbs";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="sb-footer sb-glow">
      <GlassOrbs preset="footer" />
      <div className="sb-footer-inner">
        <div>
          <Logo variant="dark" />
          <p>{CENTER.tagline}. 교육·멘토링·네트워크·투자 연계로 중장년의 기술창업을 돕습니다.</p>
          <ul>
            <li>{CENTER.address}</li>
            <li>{CENTER.transit.join(" · ")}</li>
          </ul>
        </div>
        <div>
          <b>바로가기</b>
          <ul>
            {[...MAIN_NAV, ...EXTRA_NAV].map((item) => (
              <li key={item.label}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <b>문의</b>
          <ul>
            <li>
              전화 <a href={`tel:${CENTER.phone.replace(/-/g, "")}`}>{CENTER.phone}</a>
            </li>
            <li>
              메일 <a href={`mailto:${CENTER.email}`}>{CENTER.email}</a>
            </li>
          </ul>
        </div>
        <div className="sb-footer-note">
          <span>
            © {year} {CENTER.name}
          </span>
          <span>{CENTER.since}</span>
        </div>
      </div>
    </footer>
  );
}
