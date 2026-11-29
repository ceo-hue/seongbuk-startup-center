"use client";

import { ROLE_LABELS, type UserRole } from "@/lib/permissions";

interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  company?: string;
  position?: string;
  isVerified: boolean;
  createdAt: string;
  lastLoginAt?: string;
  loginCount: number;
}

interface ProfileSectionProps {
  user: User;
}

export function ProfileSection({ user }: ProfileSectionProps) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-4 text-lg font-semibold text-ink">기본 정보</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-surface p-4">
            <span className="text-muted">이름</span>
            <span className="font-medium text-ink">{user.name}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-surface p-4">
            <span className="text-muted">이메일</span>
            <span className="font-medium text-ink">{user.email}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-surface p-4">
            <span className="text-muted">회원 등급</span>
            <span className="font-medium text-ink">{ROLE_LABELS[user.role]}</span>
          </div>
          {user.phone && (
            <div className="flex items-center justify-between rounded-lg bg-surface p-4">
              <span className="text-muted">연락처</span>
              <span className="font-medium text-ink">{user.phone}</span>
            </div>
          )}
          {user.company && (
            <div className="flex items-center justify-between rounded-lg bg-surface p-4">
              <span className="text-muted">소속</span>
              <span className="font-medium text-ink">{user.company}</span>
            </div>
          )}
          {user.position && (
            <div className="flex items-center justify-between rounded-lg bg-surface p-4">
              <span className="text-muted">직책</span>
              <span className="font-medium text-ink">{user.position}</span>
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-lg font-semibold text-ink">계정 상태</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-surface p-4">
            <span className="text-muted">가입일</span>
            <span className="font-medium text-ink">
              {new Date(user.createdAt).toLocaleDateString("ko-KR", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
          {user.lastLoginAt && (
            <div className="flex items-center justify-between rounded-lg bg-surface p-4">
              <span className="text-muted">마지막 로그인</span>
              <span className="font-medium text-ink">
                {new Date(user.lastLoginAt).toLocaleDateString("ko-KR", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between rounded-lg bg-surface p-4">
            <span className="text-muted">총 로그인 횟수</span>
            <span className="font-medium text-ink">{user.loginCount}회</span>
          </div>
        </div>
      </div>

      {user.role === "USER" && (
        <div className="rounded-lg border border-line bg-accent-tint p-4 text-sm text-ink">
          센터에 입주했거나 졸업한 기업이라면 <b>기업 회원 신청</b> 탭에서 입주기업·졸업기업 회원으로 신청할 수 있어요.
          승인되면 입주기업 캘린더와 회원 전용 소식을 볼 수 있어요.
        </div>
      )}
    </div>
  );
}
