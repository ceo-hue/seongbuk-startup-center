"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

const photos = [
  { src: "/brand/hero-album/education.webp", label: "창업 교육", alt: "강의를 들으며 노트에 필기하는 중장년 참가자" },
  { src: "/brand/hero-album/mentoring.webp", label: "멘토링", alt: "탁자에서 창업 계획을 함께 검토하는 두 사람" },
  { src: "/brand/hero-album/workspace.webp", label: "입주 공간", alt: "창가를 따라 책상과 의자가 놓인 공유 업무 공간" },
  { src: "/brand/hero-album/prototype.webp", label: "시제품 제작", alt: "작업대에서 전자 시제품을 살펴보는 창업자" },
  { // 발표 사진: AMONWAT DUMKRUT, https://unsplash.com/photos/iJLvu4eJRFo
    src: "https://images.unsplash.com/photo-1786290553084-ba8e8b824a73?auto=format&fit=crop&w=900&q=78",
    label: "발표",
    alt: "무대에서 발표하는 중장년 창업자",
  },
] as const;

const finalPhoto = photos.length - 1;
const initialPhoto = Math.floor(finalPhoto / 2);
const photoAngle = Math.min(24, 360 / photos.length);
const radiusFactor = 1 / (2 * Math.tan(photoAngle * Math.PI / 360));
const wheelPixelsPerPhoto = 155;

function limitPhoto(position: number) {
  return Math.max(0, Math.min(finalPhoto, position));
}

type TouchGesture = { id: number; x: number; y: number; start: number; dragging: boolean };

export function HeroAlbum() {
  const stripRef = useRef<HTMLDivElement>(null);
  const rotorRef = useRef<HTMLDivElement>(null);
  const motion = useRef({ position: initialPhoto, goal: initialPhoto, selected: initialPhoto, frame: 0 });
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gesture = useRef<TouchGesture | null>(null);
  const pendingFocus = useRef<number | null>(null);
  const [selected, setSelected] = useState(initialPhoto);

  const paint = useCallback((position: number) => {
    const state = motion.current;
    state.position = position;
    rotorRef.current?.style.setProperty("--album-turn", `${-position * photoAngle}deg`);

    const nearest = Math.round(position);
    if (nearest !== state.selected) {
      state.selected = nearest;
      setSelected(nearest);
    }
  }, []);

  const turnTo = useCallback((position: number, direct = false) => {
    const state = motion.current;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () => preference.matches || document.documentElement.dataset.motion === "reduced";
    state.goal = limitPhoto(position);

    if (direct || reduced()) {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      paint(reduced() ? Math.round(state.goal) : state.goal);
      return;
    }
    if (state.frame) return;

    let previous = performance.now();
    function step(now: number) {
      const remaining = state.goal - state.position;
      if (reduced() || Math.abs(remaining) < .002) {
        state.frame = 0;
        paint(reduced() ? Math.round(state.goal) : state.goal);
        return;
      }
      const progress = 1 - Math.exp(-Math.min(now - previous, 48) / 68);
      previous = now;
      paint(state.position + remaining * progress);
      state.frame = requestAnimationFrame(step);
    }
    state.frame = requestAnimationFrame(step);
  }, [paint]);

  const cancelWheelSnap = useCallback(() => {
    if (wheelTimer.current !== null) {
      clearTimeout(wheelTimer.current);
      wheelTimer.current = null;
    }
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const state = motion.current;

    function handleWheel(event: WheelEvent) {
      if (!strip || event.ctrlKey || event.metaKey || gesture.current?.dragging) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 36
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? strip.clientHeight : 1;
      const travel = Math.max(-1.15, Math.min(1.15, delta * unit / wheelPixelsPerPhoto));
      const next = limitPhoto(state.goal + travel);
      if (next === state.goal || !event.cancelable) return;

      event.preventDefault();
      pendingFocus.current = null;
      turnTo(next);
      cancelWheelSnap();
      wheelTimer.current = setTimeout(() => {
        wheelTimer.current = null;
        turnTo(Math.round(state.goal));
      }, 135);
    }

    strip.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      strip.removeEventListener("wheel", handleWheel);
      cancelWheelSnap();
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, [cancelWheelSnap, turnTo]);

  useEffect(() => {
    if (pendingFocus.current !== selected) return;

    const photo = rotorRef.current?.children.item(selected);
    if (photo instanceof HTMLElement) photo.focus({ preventScroll: true });
    pendingFocus.current = null;
  }, [selected]);

  function selectPhoto(index: number, focus = false) {
    cancelWheelSnap();
    const next = limitPhoto(index);
    pendingFocus.current = null;
    turnTo(next);
    if (focus) {
      const photo = rotorRef.current?.children.item(next);
      if (photo instanceof HTMLElement) {
        if (photo.hasAttribute("data-behind")) pendingFocus.current = next;
        else photo.focus({ preventScroll: true });
      }
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: motion.current.position, dragging: false };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const touch = gesture.current;
    if (!touch || touch.id !== event.pointerId) return;

    const horizontal = event.clientX - touch.x;
    if (!touch.dragging) {
      if (Math.abs(horizontal) < 9 || Math.abs(horizontal) <= Math.abs(event.clientY - touch.y)) return;
      touch.dragging = true;
      cancelWheelSnap();
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    turnTo(touch.start - horizontal / Math.max(145, event.currentTarget.clientWidth * .52), true);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const touch = gesture.current;
    if (!touch || touch.id !== event.pointerId) return;

    gesture.current = null;
    if (!touch.dragging) return;

    const position = motion.current.goal;
    const start = Math.round(touch.start);
    let next = Math.round(position);
    if (event.type !== "pointercancel" && next === start && Math.abs(position - touch.start) > .25) {
      next += Math.sign(position - touch.start);
    }
    selectPhoto(next);
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    const current = Math.round(motion.current.goal);
    switch (event.key) {
      case "ArrowLeft": next = current - 1; break;
      case "ArrowRight": next = current + 1; break;
      case "Home": next = 0; break;
      case "End": next = finalPhoto; break;
      default: return;
    }
    event.preventDefault();
    selectPhoto(next, true);
  }

  return (
    <div
      className="sb-album"
      style={{
        "--album-radius-factor": radiusFactor,
        "--album-initial-turn": `${-initialPhoto * photoAngle}deg`,
      } as CSSProperties}
    >
      <div
        ref={stripRef}
        className="sb-album-strip"
        role="group"
        aria-label="센터 활동 사진 앨범"
        aria-describedby="home-album-gesture"
        onKeyDown={handleKey}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishSwipe}
        onPointerCancel={finishSwipe}
      >
        <div className="sb-album-lens">
          <div ref={rotorRef} className="sb-album-rotor">
            {photos.map((photo, index) => {
              const active = index === selected;
              const behind = Math.abs(index - selected) * photoAngle > 80 + photoAngle / 2;

              return (
                <button
                  key={photo.src}
                  type="button"
                  className="sb-album-photo"
                  aria-pressed={active}
                  aria-label={photo.label}
                  data-behind={behind || undefined}
                  tabIndex={active ? 0 : -1}
                  style={{ "--album-angle": `${index * photoAngle}deg` } as CSSProperties}
                  onClick={() => selectPhoto(index)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={720}
                    height={900}
                    fetchPriority={index === initialPhoto ? "high" : undefined}
                    loading={Math.abs(index - initialPhoto) > 2 ? "lazy" : undefined}
                    decoding="async"
                    draggable={false}
                  />
                  <span className="sb-album-caption">{photo.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="sr-only" id="home-album-gesture">
        사진에 초점을 맞추고 좌우 방향키로 넘길 수 있습니다.
      </p>
      <p className="sr-only" aria-live="polite">{photos[selected].label} {selected + 1} / {photos.length}</p>
    </div>
  );
}
