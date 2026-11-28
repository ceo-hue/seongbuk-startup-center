// 화면 설정 (테마·글자 크기·움직임·흐림) — 이 브라우저(localStorage)에만 저장하고 서버로 보내지 않는다.

export type ThemeSetting = "light" | "dark" | "system";
export type TextSetting = "normal" | "large" | "xlarge";

export interface SiteSettings {
  theme: ThemeSetting;
  text: TextSetting;
  reduceMotion: boolean;
  reduceBlur: boolean;
}

export const SETTINGS_KEY = "sbsc:settings";

// 중장년 대상이라 기본 글자 크기를 "크게"로 둔다 (docs/rebuild/01-구성기획.md 7장 ②·④).
export const DEFAULT_SETTINGS: SiteSettings = {
  theme: "light",
  text: "large",
  reduceMotion: false,
  reduceBlur: false,
};

export function readSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      theme: ["light", "dark", "system"].includes(parsed.theme as string) ? (parsed.theme as ThemeSetting) : DEFAULT_SETTINGS.theme,
      text: ["normal", "large", "xlarge"].includes(parsed.text as string) ? (parsed.text as TextSetting) : DEFAULT_SETTINGS.text,
      reduceMotion: typeof parsed.reduceMotion === "boolean" ? parsed.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
      reduceBlur: typeof parsed.reduceBlur === "boolean" ? parsed.reduceBlur : DEFAULT_SETTINGS.reduceBlur,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(s: SiteSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // 사생활 보호 모드 등에서 저장이 막혀도 화면은 그대로 동작한다.
  }
}

export function applySettings(s: SiteSettings) {
  const root = document.documentElement;
  root.setAttribute("data-theme", s.theme);
  root.setAttribute("data-text", s.text);
  if (s.reduceMotion) root.setAttribute("data-motion", "reduced");
  else root.removeAttribute("data-motion");
  if (s.reduceBlur) root.setAttribute("data-blur", "off");
  else root.removeAttribute("data-blur");
}

// 첫 화면을 그리기 전에 저장된 설정을 적용해 깜빡임을 막는 스크립트 (layout <head>에 삽입).
export const SETTINGS_BOOT_SCRIPT = `(function(){var d=document.documentElement,s={};try{s=JSON.parse(localStorage.getItem(${JSON.stringify(
  SETTINGS_KEY
)})||"{}")||{}}catch(e){}d.setAttribute("data-theme",/^(light|dark|system)$/.test(s.theme)?s.theme:${JSON.stringify(
  DEFAULT_SETTINGS.theme
)});d.setAttribute("data-text",/^(normal|large|xlarge)$/.test(s.text)?s.text:${JSON.stringify(
  DEFAULT_SETTINGS.text
)});if(s.reduceMotion)d.setAttribute("data-motion","reduced");if(s.reduceBlur)d.setAttribute("data-blur","off")})();`;
