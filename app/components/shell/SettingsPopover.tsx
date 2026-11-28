"use client";

import React, { useEffect, useRef } from "react";
import { DEFAULT_SETTINGS, SiteSettings, TextSetting, ThemeSetting } from "./settings";

const THEMES: { v: ThemeSetting; label: string }[] = [
  { v: "light", label: "밝게" },
  { v: "dark", label: "어둡게" },
  { v: "system", label: "기기 설정" },
];

const TEXTS: { v: TextSetting; label: string }[] = [
  { v: "normal", label: "보통" },
  { v: "large", label: "크게" },
  { v: "xlarge", label: "아주 크게" },
];

interface Props {
  id: string;
  settings: SiteSettings;
  onChange: (next: SiteSettings) => void;
  onClose: () => void;
}

export function SettingsPopover({ id, settings, onChange, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();
  }, []);

  const set = (patch: Partial<SiteSettings>) => onChange({ ...settings, ...patch });

  return (
    <div className="sb-pop" id={id} role="dialog" aria-label="화면 설정" ref={ref}>
      <h2>화면 설정</h2>
      <p className="sb-hint">이 기기의 브라우저에만 저장돼요.</p>

      <div className="sb-row">
        <span className="sb-lab" id={`${id}-text`}>글자 크기</span>
        <div className="sb-seg" role="group" aria-labelledby={`${id}-text`}>
          {TEXTS.map((t) => (
            <button key={t.v} type="button" aria-pressed={settings.text === t.v} onClick={() => set({ text: t.v })}>
              {t.label}
            </button>
          ))}
        </div>
        <span className="sb-desc">사이트 전체 글자와 버튼이 함께 커져요.</span>
      </div>

      <div className="sb-row">
        <span className="sb-lab" id={`${id}-theme`}>화면 밝기</span>
        <div className="sb-seg" role="group" aria-labelledby={`${id}-theme`}>
          {THEMES.map((t) => (
            <button key={t.v} type="button" aria-pressed={settings.theme === t.v} onClick={() => set({ theme: t.v })}>
              {t.label}
            </button>
          ))}
        </div>
        <span className="sb-desc">&ldquo;기기 설정&rdquo;은 휴대폰·컴퓨터의 어두운 모드 설정을 따라가요.</span>
      </div>

      <div className="sb-row">
        <div className="sb-sw">
          <div>
            <span className="sb-lab" id={`${id}-motion`}>움직임 줄이기</span>
            <div className="sb-desc">화면이 움직이는 연출을 줄여요.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.reduceMotion}
            aria-labelledby={`${id}-motion`}
            onClick={() => set({ reduceMotion: !settings.reduceMotion })}
          />
        </div>
      </div>

      <div className="sb-row">
        <div className="sb-sw">
          <div>
            <span className="sb-lab" id={`${id}-blur`}>흐림 효과 줄이기</span>
            <div className="sb-desc">메뉴 뒤의 유리 같은 흐림을 꺼서 더 또렷하게 보여요.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.reduceBlur}
            aria-labelledby={`${id}-blur`}
            onClick={() => set({ reduceBlur: !settings.reduceBlur })}
          />
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button type="button" className="sb-reset" onClick={() => onChange({ ...DEFAULT_SETTINGS })}>
          처음 설정으로 되돌리기
        </button>
        <button type="button" className="sb-reset" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
