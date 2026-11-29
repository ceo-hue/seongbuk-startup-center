"use client";

// 프로그램 상세 오른쪽 패널 — 신청하기 / 내 신청 상태 (Plumbline "반응" 패널 자리)
import React, { useState } from "react";
import Link from "next/link";
import { burst } from "@/app/components/fx/burst";

type Status = "PENDING" | "APPROVED" | "REJECTED";

const STATUS: Record<Status, { label: string; tone: string; note: string }> = {
  PENDING: { label: "검토 중", tone: "is-warn", note: "센터에서 신청 내용을 확인하고 있어요." },
  APPROVED: { label: "승인", tone: "is-ok", note: "참여가 확정됐어요. 자세한 안내는 연락드릴게요." },
  REJECTED: { label: "반려", tone: "is-danger", note: "이번에는 함께하기 어려워요. 문의는 센터로 연락 주세요." },
};

interface Props {
  programId: number;
  programTitle: string;
  loggedIn: boolean;
  existing: { status: string; reviewNote: string | null } | null;
}

export function ApplyPanel({ programId, programTitle, loggedIn, existing }: Props) {
  const [status, setStatus] = useState<Status | null>((existing?.status as Status) ?? null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  if (!loggedIn) {
    return (
      <div className="sb-panel">
        <h2>신청하기</h2>
        <p className="sb-muted" style={{ fontSize: ".9rem" }}>
          프로그램 신청은 회원만 할 수 있어요. 로그인하거나 회원가입 후 신청해 주세요.
        </p>
        <Link className="sb-btn is-primary is-block" href={`/login?next=/programs/${programId}`}>
          로그인하고 신청하기
        </Link>
        <Link className="sb-btn is-block" href="/register">
          회원가입
        </Link>
      </div>
    );
  }

  if (status) {
    const s = STATUS[status] ?? STATUS.PENDING;
    return (
      <div className="sb-panel">
        <h2>내 신청 상태</h2>
        <div>
          <span className={`sb-status ${s.tone}`}>{s.label}</span>
        </div>
        <p className="sb-muted" style={{ fontSize: ".9rem" }}>
          {s.note}
        </p>
        {existing?.reviewNote && existing.status === status && <p style={{ fontSize: ".9rem" }}>센터 메모: {existing.reviewNote}</p>}
        {status === "REJECTED" && (
          <button
            type="button"
            className="sb-btn is-accent is-block"
            onClick={() => {
              setStatus(null);
              setOpen(true);
            }}
          >
            다시 신청하기
          </button>
        )}
        <Link className="sb-btn is-block" href="/mypage">
          마이페이지에서 보기
        </Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget; // await 뒤에는 currentTarget이 비므로 미리 잡아 둔다
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId, programTitle, message: message.trim() || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "신청하지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      burst(form);
      setStatus("PENDING");
    } catch {
      setError("신청하지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="sb-panel">
      <h2>신청하기</h2>
      {!open ? (
        <>
          <p className="sb-muted" style={{ fontSize: ".9rem" }}>
            신청하면 센터에서 확인 후 승인 여부를 알려 드려요.
          </p>
          <button type="button" className="sb-btn is-accent is-block" onClick={() => setOpen(true)}>
            이 프로그램 신청하기
          </button>
        </>
      ) : (
        <form className="sb-form" onSubmit={submit}>
          <div className="sb-field">
            <label htmlFor="apply-msg">하고 싶은 말 (선택)</label>
            <textarea
              id="apply-msg"
              className="sb-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="창업 아이템이나 참여 이유를 간단히 적어 주세요."
              maxLength={1000}
            />
          </div>
          {error && (
            <p className="sb-alert is-danger" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="sb-btn is-accent is-block" disabled={sending}>
            {sending ? "보내는 중…" : "신청서 보내기"}
          </button>
          <button type="button" className="sb-btn is-block" onClick={() => setOpen(false)} disabled={sending}>
            취소
          </button>
        </form>
      )}
    </div>
  );
}
