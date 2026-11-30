"use client";

// 프로그램 상세 오른쪽 패널 — 신청하기 / 내 신청 상태 / 신청 취소
import React, { useState } from "react";
import Link from "next/link";
import { burst } from "@/app/components/fx/burst";
import {
  APPLICATION_STATUS,
  CANCELABLE_STATUSES,
  isApplicationStatus,
  type ApplicationStatus,
  type ApplyWindow,
} from "@/lib/application-status";

interface Props {
  programId: number;
  programTitle: string;
  loggedIn: boolean;
  existing: { id: number; status: string; reviewNote: string | null } | null;
  applyState: ApplyWindow;
}

export function ApplyPanel({ programId, programTitle, loggedIn, existing, applyState }: Props) {
  const initial = existing && isApplicationStatus(existing.status) ? existing.status : null;
  const [status, setStatus] = useState<ApplicationStatus | null>(initial);
  const [appId, setAppId] = useState<number | null>(existing?.id ?? null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const seatsNote = applyState.open && applyState.seatsLeft !== null ? `남은 자리 ${applyState.seatsLeft}명` : null;
  const closesNote = applyState.open && applyState.closesOn ? `${applyState.closesOn.replaceAll("-", ".")} 마감` : null;

  if (!loggedIn) {
    return (
      <div className="sb-panel">
        <h2>신청하기</h2>
        <p className="sb-muted" style={{ fontSize: ".9rem" }}>
          {applyState.open
            ? "프로그램 신청은 회원만 할 수 있어요. 로그인하거나 회원가입 후 신청해 주세요."
            : applyState.message}
        </p>
        {applyState.open && (
          <>
            <Link className="sb-btn is-primary is-block" href={`/login?next=/programs/${programId}`}>
              로그인하고 신청하기
            </Link>
            <Link className="sb-btn is-block" href="/register">
              회원가입
            </Link>
          </>
        )}
      </div>
    );
  }

  const cancel = async () => {
    if (!appId || !confirm(`"${programTitle}" 신청을 취소할까요?\n취소한 뒤에도 신청 기간 안이면 다시 신청할 수 있어요.`)) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/applications/${appId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "취소하지 못했어요.");
        return;
      }
      setStatus("CANCELED");
    } catch {
      setError("취소하지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setSending(false);
    }
  };

  // 진행 중인 신청이 있으면 상태를 보여 준다 (반려·취소면 다시 신청할 수 있게)
  if (status && (!open || (status !== "REJECTED" && status !== "CANCELED"))) {
    const s = APPLICATION_STATUS[status];
    const canReapply = (status === "REJECTED" || status === "CANCELED") && applyState.open;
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
        {error && (
          <p className="sb-alert is-danger" role="alert">
            {error}
          </p>
        )}
        {canReapply && (
          <button type="button" className="sb-btn is-accent is-block" onClick={() => setOpen(true)}>
            다시 신청하기
          </button>
        )}
        {CANCELABLE_STATUSES.includes(status) && appId && (
          <button type="button" className="sb-btn is-block" onClick={cancel} disabled={sending}>
            {sending ? "취소하는 중…" : "신청 취소"}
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
        body: JSON.stringify({ programId, message: message.trim() || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "신청하지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      burst(form);
      setAppId(data.id ?? null);
      setStatus("PENDING");
      setOpen(false);
    } catch {
      setError("신청하지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setSending(false);
    }
  };

  if (!applyState.open) {
    return (
      <div className="sb-panel">
        <h2>신청하기</h2>
        <p className="sb-muted" style={{ fontSize: ".9rem" }}>
          {applyState.message}
        </p>
        <button type="button" className="sb-btn is-block" disabled>
          {applyState.reason === "FULL" ? "정원 마감" : applyState.reason === "NOT_YET" ? "신청 전" : "신청 마감"}
        </button>
      </div>
    );
  }

  return (
    <div className="sb-panel">
      <h2>신청하기</h2>
      {(seatsNote || closesNote) && (
        <p style={{ fontSize: ".9rem", fontWeight: 700 }}>{[closesNote, seatsNote].filter(Boolean).join(" · ")}</p>
      )}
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
