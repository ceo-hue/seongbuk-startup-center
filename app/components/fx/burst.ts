// 신청 완료 순간의 짧은 폭죽 (NoraVale 스티커 폭죽의 가벼운 버전). 1.2초 뒤 스스로 사라진다.
// 로고 색(남색·주황)과 라벤더·민트를 섞는다. 움직임 줄이기 설정이면 터뜨리지 않는다.
const COLORS = ["#2D3192", "#F48032", "#AAA8FF", "#2FE0C0", "#FFD36B", "#4A50D9"];

export function burst(fromEl?: Element | null) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  if (root.getAttribute("data-motion") === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rect = fromEl?.getBoundingClientRect();
  const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;

  const layer = document.createElement("div");
  layer.className = "sb-burst";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 36; i++) {
    const p = document.createElement("i");
    const a = (Math.PI * 2 * i) / 36 + Math.random() * 0.4;
    const d = 90 + Math.random() * 160;
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    p.style.background = COLORS[i % COLORS.length];
    p.style.borderRadius = i % 3 === 0 ? "50%" : "2px";
    p.style.setProperty("--bx", `${Math.cos(a) * d}px`);
    p.style.setProperty("--by", `${Math.sin(a) * d + 60}px`);
    p.style.setProperty("--br", `${Math.round(Math.random() * 540 - 270)}deg`);
    p.style.animationDelay = `${Math.random() * 0.08}s`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 1400);
}
