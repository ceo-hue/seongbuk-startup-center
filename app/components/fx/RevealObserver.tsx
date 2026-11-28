"use client";

// 카드·목록이 화면에 들어올 때 살짝 떠오르게 한다.
// - 자바스크립트가 돌 때만 숨김(fx-on)을 켜서, 스크립트가 없으면 내용이 항상 보인다.
// - 처음부터 화면 안에 있는 요소는 건드리지 않는다(깜빡임 방지).
// - "움직임 줄이기" 설정이나 기기의 동작 줄이기 설정이면 아무것도 하지 않는다.
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const TARGETS = "#main .sb-card, #main .sb-item, #main .sb-sechead, #main .sb-panel";

function motionAllowed() {
  const root = document.documentElement;
  if (root.getAttribute("data-motion") === "reduced") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window) || !motionAllowed()) {
      document.documentElement.classList.remove("fx-on");
      return;
    }
    document.documentElement.classList.add("fx-on");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    const vh = window.innerHeight;
    const els = Array.from(document.querySelectorAll<HTMLElement>(TARGETS));
    let col = 0;
    for (const el of els) {
      if (el.classList.contains("sb-reveal")) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        if (el.classList.contains("sb-strategy")) el.classList.add("is-in");
        continue;
      }
      el.style.setProperty("--rd", `${(col++ % 3) * 0.08}s`);
      el.classList.add("sb-reveal");
      io.observe(el);
    }
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
