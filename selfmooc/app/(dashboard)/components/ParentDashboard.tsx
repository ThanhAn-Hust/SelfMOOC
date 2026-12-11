'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell, Calendar, MessageSquare, Users } from 'lucide-react';
import { getDashboardStatsAction } from '@/modules/classes/controller/dashboard.action';
import { getMyNotificationsAction } from '@/modules/notifications/notification.action';
import type { NotificationDTO } from '@/lib/types';

interface ParentChildStat {
  student_id: number;
  student_name: string;
  class_name?: string;
  avg_grade: string | number;
  absences: string | number;
}

export default function ParentDashboard() {
  const [childrenStats, setChildrenStats] = useState<ParentChildStat[]>([]);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      const [statsRes, notifRes] = await Promise.all([
        getDashboardStatsAction(),
        getMyNotificationsAction(),
      ]);
      if (cancelled) return;
      if (statsRes.success && Array.isArray(statsRes.data)) {
        setChildrenStats(statsRes.data as ParentChildStat[]);
      }
      if (notifRes.success) {
        setNotifications((notifRes.data as unknown as NotificationDTO[]).slice(0, 5));
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6">
        {childrenStats.length > 0 ? (
          childrenStats.map((child) => (
            <section
              key={child.student_id}
              className="bg-[var(--bg-surface)] p-5 sm:p-6 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] space-y-5"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center text-lg font-semibold shrink-0">
                  {child.student_name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink-primary)] truncate">
                    Học sinh: {child.student_name}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)]">
                    Lớp: {child.class_name || 'Đã phân lớp'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[var(--bg-subtle)]/50 p-4 rounded-[var(--radius-md)]">
                <div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">Điểm trung bình</p>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-[var(--status-success)] mt-1">
                    {Number(child.avg_grade).toFixed(1)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">Số buổi nghỉ</p>
                  <p
                    className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                      Number(child.absences) > 3
                        ? 'text-[var(--status-danger)]'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {child.absences || 0}
                  </p>
                </div>

                <div className="flex flex-col justify-between">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">Trao đổi với GV</p>
                  <Link
                    href="/chats"
                    className="text-sm font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1.5 mt-1"
                  >
                    <MessageSquare className="w-4 h-4" strokeWidth={1.75} />
                    <span>Nhắn tin cho GV</span>
                  </Link>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/family"
                  className="min-h-[42px] px-5 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors duration-150 ease-out inline-flex items-center justify-center"
                >
                  Xem chi tiết học tập
                </Link>
                <Link
                  href={`/schedule?studentId=${child.student_id}`}
                  className="min-h-[42px] px-5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--ink-primary)] text-sm font-medium rounded-[var(--radius-md)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 ease-out inline-flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-4 h-4" strokeWidth={1.75} />
                  <span>Xem lịch học của con</span>
                </Link>
              </div>
            </section>
          ))
        ) : (
          <div className="text-center py-12 px-4 bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)]">
            <Users className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <p className="text-base font-semibold text-[var(--ink-secondary)]">
              Bạn chưa liên kết tài khoản với con em mình.
            </p>
            <Link
              href="/family"
              className="mt-4 inline-flex items-center justify-center min-h-[42px] px-6 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors duration-150 ease-out"
            >
              Liên kết ngay
            </Link>
          </div>
        )}
      </div>

      <section className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center gap-2">
          <Bell className="w-5 h-5 text-[var(--brand-accent)]" strokeWidth={1.75} />
          <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink-primary)]">
            Thông báo từ giáo viên
          </h2>
        </div>
        {notifications.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ink-muted)]">Chưa có thông báo mới.</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {notifications.map((n) => (
              <div key={n._id} className="p-4 sm:p-5">
                <p className="text-[15px] font-medium text-[var(--ink-primary)]">{n.title}</p>
                <p className="text-sm text-[var(--ink-muted)] mt-1 leading-relaxed">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
