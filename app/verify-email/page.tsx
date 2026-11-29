"use client";

// 이메일 인증 링크가 열리는 화면 — 열리면 바로 인증을 처리하고 결과를 보여 준다.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/app/components/site/AuthShell";

type State = { kind: "working" } | { kind: "done"; email: string } | { kind: "expired"; email?: string } | { kind: "invalid"; message: string };

export default function VerifyEmailPage() {
  const [state, setState] = useState<State>({ kind: "working" });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // 개발 모드의 이중 실행 방지 (토큰은 한 번만 쓸 수 있음)
    ran.current = true;
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    if (!token) {
      setState({ kind: "invalid", message: "인증 링크가 올바르지 않아요. 메일의 링크를 다시 눌러 주세요." });
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok) setState({ kind: "done", email: data.email ?? "" });
        else if (data.code === "EXPIRED") setState({ kind: "expired", email: data.email });
        else setState({ kind: "invalid", message: data.error || "인증하지 못했어요." });
      })
      .catch(() => setState({ kind: "invalid", message: "인증하지 못했어요. 인터넷 연결을 확인한 뒤 메일의 링크를 다시 눌러 주세요." }));
  }, []);

  return (
    <AuthShell
      kicker="회원 서비스"
      title="이메일 인증"
      lede="가입할 때 적은 이메일이 본인 것인지 확인하는 단계예요. 인증이 끝나면 바로 로그인해서 프로그램을 신청할 수 있어요."
      points={["메일의 링크는 24시간 동안 유효", "링크가 만료되면 로그인 화면에서 다시 받기", "입주·졸업기업은 로그인 후 기업 회원 신청"]}
    >
      <div className="sb-form" role="status" aria-live="polite">
        {state.kind === "working" && <p className="sb-muted">인증하고 있어요…</p>}

        {state.kind === "done" && (
          <>
            <p className="sb-alert is-ok">
              <b>이메일 인증이 끝났어요.</b>
              <br />
              이제 로그인할 수 있어요.
            </p>
            <Link className="sb-btn is-primary is-block" href={state.email ? `/login?email=${encodeURIComponent(state.email)}` : "/login"}>
              로그인하러 가기
            </Link>
          </>
        )}

        {state.kind === "expired" && (
          <>
            <p className="sb-alert is-warn">
              <b>인증 링크의 유효 시간(24시간)이 지났어요.</b>
              <br />
              로그인 화면에서 이메일과 비밀번호를 넣으면 인증 메일을 다시 받을 수 있어요.
            </p>
            <Link className="sb-btn is-primary is-block" href={state.email ? `/login?email=${encodeURIComponent(state.email)}` : "/login"}>
              로그인 화면으로
            </Link>
          </>
        )}

        {state.kind === "invalid" && (
          <>
            <p className="sb-alert is-danger">{state.message}</p>
            <Link className="sb-btn is-block" href="/login">
              로그인 화면으로
            </Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}
