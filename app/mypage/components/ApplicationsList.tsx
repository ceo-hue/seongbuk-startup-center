"use client";

import { useState, useEffect } from "react";
import {
  APPLICATION_STATUS,
  CANCELABLE_STATUSES,
  isApplicationStatus,
  type ApplicationStatus,
} from "@/lib/application-status";
import { addToTally, emptyTally } from "@/lib/tally";

interface Application {
  id: number;
  programId: number | null;
  programTitle: string;
  status: string;
  message?: string;
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  resultAt?: string;
  canceledAt?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
}

interface EventParticipation {
  id: number;
  status: string;
  user: User;
  createdAt: string;
}

interface EventComment {
  id: number;
  content: string;
  user: User;
  createdAt: string;
}

interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  location?: string;
  category?: string;
  maxParticipants?: number;
  participations: EventParticipation[];
  comments: EventComment[];
  createdAt: string;
}

interface ApplicationsListProps {
  userId: number;
}

export function ApplicationsList({ userId }: ApplicationsListProps) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchApplications();
    fetchCalendarEvents();
  }, []);

  const fetchApplications = async () => {
    try {
      const res = await fetch("/api/applications");
      if (res.ok) {
        const data = await res.json();
        setApplications(data);
      }
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCalendarEvents = async () => {
    try {
      const res = await fetch("/api/calendar/events");
      if (res.ok) {
        const data = await res.json();
        setCalendarEvents(data);
      }
    } catch (error) {
      console.error("Failed to fetch calendar", error);
    }
  };

  const cancelApplication = async (application: Application) => {
    if (!confirm(`"${application.programTitle}" 신청을 취소할까요?
취소한 뒤에도 신청 기간 안이면 다시 신청할 수 있어요.`)) return;
    try {
      const res = await fetch(`/api/applications/${application.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "취소하지 못했어요.");
        return;
      }
      fetchApplications();
    } catch {
      alert("취소하지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
  };

  // 내 신청 누계 (관리 화면 "현황·누계"와 같은 기준)
  const tally = applications.reduce((t, a) => {
    addToTally(t, a.status);
    return t;
  }, emptyTally());

  const getMyParticipation = (event: CalendarEvent) => {
    return event.participations.find((p) => p.user.id === userId);
  };

  const getMyComments = (event: CalendarEvent) => {
    return event.comments.filter((c) => c.user.id === userId);
  };

  const getParticipationStatus = (event: CalendarEvent) => {
    const participation = getMyParticipation(event);
    if (!participation) return "NOT_PARTICIPATED";
    return participation.status;
  };

  // 통계 계산
  const stats = {
    attending: calendarEvents.filter((e) => getParticipationStatus(e) === "ATTENDING").length,
    notAttending: calendarEvents.filter((e) => getParticipationStatus(e) === "NOT_ATTENDING").length,
    notParticipated: calendarEvents.filter((e) => getParticipationStatus(e) === "NOT_PARTICIPATED").length,
    totalComments: calendarEvents.reduce((sum, e) => sum + getMyComments(e).length, 0),
  };

  if (isLoading) {
    return <div className="text-center text-muted">로딩 중...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 프로그램 신청 내역 */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-ink">프로그램 신청 내역</h3>
          <span className="text-sm text-muted">총 {applications.length}건</span>
        </div>

        {applications.length > 0 && (
          <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["신청", tally.applied],
              ["승인", tally.approved],
              ["참석", tally.attended],
              ["수료", tally.completed],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-surface p-3 text-center">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="text-xl font-bold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {applications.length === 0 ? (
          <div className="rounded-lg bg-surface p-8 text-center">
            <p className="text-muted">아직 신청 내역이 없습니다.</p>
            <p className="mt-2 text-sm text-muted">
              프로그램에 신청하면 여기에 표시됩니다.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((application) => (
              <div
                key={application.id}
                className="rounded-lg bg-surface p-4 transition-colors hover:bg-ink-tint"
              >
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-ink">
                      {application.programTitle}
                    </h4>
                    <p className="mt-1 text-sm text-muted">
                      신청일: {new Date(application.appliedAt).toLocaleDateString("ko-KR")}
                    </p>
                  </div>
                  <span className={`sb-status ${isApplicationStatus(application.status) ? APPLICATION_STATUS[application.status].tone : ""}`}>
                    {isApplicationStatus(application.status) ? APPLICATION_STATUS[application.status].label : application.status}
                  </span>
                </div>

                {application.message && (
                  <div className="mb-3 rounded-lg bg-surface p-3">
                    <p className="text-sm text-muted">신청 메시지:</p>
                    <p className="mt-1 text-sm text-ink">{application.message}</p>
                  </div>
                )}

                {application.reviewedAt && (
                  <div className="mt-3 rounded-lg border-t border-line pt-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted">
                        검토일: {new Date(application.reviewedAt).toLocaleDateString("ko-KR")}
                      </span>
                      {application.reviewedBy && (
                        <span className="text-muted">검토자: {application.reviewedBy}</span>
                      )}
                    </div>
                    {application.reviewNote && (
                      <div className="mt-2 rounded-lg bg-surface p-3">
                        <p className="text-sm text-muted">검토 의견:</p>
                        <p className="mt-1 text-sm text-ink">{application.reviewNote}</p>
                      </div>
                    )}
                  </div>
                )}

                {isApplicationStatus(application.status) && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-muted">{APPLICATION_STATUS[application.status].note}</span>
                    <span className="flex gap-2">
                      {application.programId && (
                        <a className="sb-btn" href={`/programs/${application.programId}`}>
                          프로그램 보기
                        </a>
                      )}
                      {CANCELABLE_STATUSES.includes(application.status as ApplicationStatus) && (
                        <button type="button" className="sb-btn" onClick={() => cancelApplication(application)}>
                          신청 취소
                        </button>
                      )}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 센터일정 참여 현황 */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-ink">센터일정 참여 현황</h3>
          <span className="text-sm text-muted">총 {calendarEvents.length}개 이벤트</span>
        </div>

        {/* 통계 요약 */}
        <div className="mb-4 grid grid-cols-4 gap-3">
          <div className="rounded-lg bg-ok-bg border border-ok p-3">
            <div className="text-2xl font-bold text-ok">{stats.attending}</div>
            <div className="mt-1 text-xs text-ok">참여</div>
          </div>
          <div className="rounded-lg bg-danger-bg border border-danger p-3">
            <div className="text-2xl font-bold text-danger">{stats.notAttending}</div>
            <div className="mt-1 text-xs text-danger">불참</div>
          </div>
          <div className="rounded-lg bg-ink-tint border border-line p-3">
            <div className="text-2xl font-bold text-muted">{stats.notParticipated}</div>
            <div className="mt-1 text-xs text-muted">미참여</div>
          </div>
          <div className="rounded-lg bg-accent-tint border border-accent p-3">
            <div className="text-2xl font-bold text-accent">{stats.totalComments}</div>
            <div className="mt-1 text-xs text-accent">댓글</div>
          </div>
        </div>

        {/* 이벤트 목록 */}
        {calendarEvents.length === 0 ? (
          <div className="rounded-lg bg-surface p-8 text-center">
            <p className="text-muted">아직 등록된 센터일정이 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {calendarEvents.map((event) => {
              const status = getParticipationStatus(event);
              const myComments = getMyComments(event);

              return (
                <div
                  key={event.id}
                  className="rounded-lg bg-surface p-4 transition-colors hover:bg-ink-tint"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-ink">{event.title}</h4>
                        {event.category && (
                          <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs text-accent">
                            {event.category}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {new Date(event.startDate).toLocaleString("ko-KR")}
                        {event.location && ` · ${event.location}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {status === "ATTENDING" && (
                        <span className="rounded-full bg-ok-bg px-3 py-1 text-xs font-medium text-ok">
                          ✓ 참여
                        </span>
                      )}
                      {status === "NOT_ATTENDING" && (
                        <span className="rounded-full bg-danger-bg px-3 py-1 text-xs font-medium text-danger">
                          ✗ 불참
                        </span>
                      )}
                      {status === "NOT_PARTICIPATED" && (
                        <span className="rounded-full bg-ink-tint px-3 py-1 text-xs font-medium text-muted">
                          미참여
                        </span>
                      )}
                      {myComments.length > 0 && (
                        <span className="rounded-full bg-accent-tint px-2 py-1 text-xs font-medium text-accent">
                          💬 {myComments.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
