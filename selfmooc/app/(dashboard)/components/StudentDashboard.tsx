'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ListChecks,
  MapPin,
} from 'lucide-react';
import { getDashboardStatsAction } from '@/modules/classes/controller/dashboard.action';
import { getMyWeeklyScheduleAction } from '@/modules/classes/controller/schedule.action';
import { getMyNotificationsAction } from '@/modules/notifications/notification.action';
import type { NotificationDTO, ScheduleItemDTO } from '@/lib/types';

interface StudentStats {
  avg_grade?: string | number;
  completed_tasks?: string | number;
  total_tasks?: string | number;
}

export default function StudentDashboard() {
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [schedule, setSchedule] = useState<ScheduleItemDTO[]>([]);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      const [statsRes, scheduleRes, notifRes] = await Promise.all([
        getDashboardStatsAction(),
        getMyWeeklyScheduleAction(),
        getMyNotificationsAction(),
      ]);
      if (cancelled) return;
      if (statsRes.success && statsRes.data && !Array.isArray(statsRes.data)) {
        setStats(statsRes.data as StudentStats);
      }
      if (scheduleRes.success) {
        setSchedule(scheduleRes.data as ScheduleItemDTO[]);
      }
      if (notifRes.success) {
        setNotifications((notifRes.data as unknown as NotificationDTO[]).slice(0, 3));
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().getDay();
  const todaySchedule = schedule.filter((s) => s.day_of_week === today);
  const completedTasks = Number(stats?.completed_tasks || 0);
  const totalTasks = Number(stats?.total_tasks || 0);
  const pendingTasks = Math.max(0, totalTasks - completedTasks);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Điểm trung bình"
          value={stats?.avg_grade ? Number(stats.avg_grade).toFixed(1) : '0.0'}
          icon={<Award className="w-5 h-5" strokeWidth={1.75} />}
          tone="brand"
        />
        <StatCard
          label="Bài đã hoàn thành"
          value={`${completedTasks}/${totalTasks}`}
          icon={<CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />}
          tone="neutral"
        />
        <StatCard
          label="Nhiệm vụ cần làm"
          value={pendingTasks}
          icon={<ListChecks className="w-5 h-5" strokeWidth={1.75} />}
          tone={pendingTasks > 0 ? 'accent' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink-primary)] flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Lịch học hôm nay</span>
            </h2>
            <Link
              href="/schedule"
              className="w-fit min-h-[40px] px-3.5 py-2 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-md)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--brand-primary)] hover:text-white transition-colors duration-150 ease-out"
            >
              <span>Xem cả tuần</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>

          {todaySchedule.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {todaySchedule.map((item) => (
                <div
                  key={item.schedule_id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-canvas)]/60 transition-colors duration-150 ease-out"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="px-3 py-2 bg-[var(--bg-subtle)] rounded-[var(--radius-md)] text-center shrink-0">
                      <span className="block text-[11px] text-[var(--ink-muted)]">Bắt đầu</span>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[var(--brand-primary)]">
                        {item.start_time.slice(0, 5)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-medium text-[var(--ink-primary)] truncate">
                        {item.class_name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Phòng {item.room || 'Chưa xếp'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {item.start_time.slice(0, 5)}–{item.end_time.slice(0, 5)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/classes/${item.class_id}`}
                    className="min-h-[40px] px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors duration-150 ease-out inline-flex items-center justify-center shrink-0"
                  >
                    Vào lớp
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 px-4 text-center text-[var(--ink-muted)]">
              <Calendar className="w-7 h-7 mx-auto mb-2 text-[var(--border-strong)]" strokeWidth={1.75} />
              <p className="text-sm font-medium">Hôm nay bạn không có tiết học nào.</p>
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="bg-[var(--brand-primary)] text-white p-5 rounded-[var(--radius-lg)] space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-white/85">
              <BookOpen className="w-4 h-4" strokeWidth={1.75} />
              <span>Không gian học tập</span>
            </div>
            <h2 className="text-[17px] font-semibold">Tiếp tục bài học hôm nay</h2>
            <p className="text-sm text-white/80 leading-relaxed">
              Xem tài liệu mới nhất và hoàn thành bài tập đúng hạn trong lớp của bạn.
            </p>
            <Link
              href="/classes"
              className="w-full min-h-[42px] py-2.5 px-4 bg-[var(--bg-surface)] text-[var(--brand-primary)] font-semibold text-sm rounded-[var(--radius-md)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 ease-out inline-flex items-center justify-center gap-1.5"
            >
              <span>Danh sách lớp học</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </section>

          <section className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
            <div className="p-4 border-b border-[var(--border-subtle)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--brand-accent)]" strokeWidth={1.75} />
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">Thông báo mới</h2>
            </div>
            {notifications.length === 0 ? (
              <p className="p-5 text-sm text-[var(--ink-muted)]">Chưa có thông báo mới.</p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {notifications.map((n) => (
                  <div key={n._id} className="p-4">
                    <p className="text-sm font-medium text-[var(--ink-primary)] line-clamp-1">
                      {n.title}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)] line-clamp-2 mt-1 leading-relaxed">
                      {n.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  tone: 'brand' | 'accent' | 'neutral';
}) {
  const iconStyle =
    tone === 'brand'
      ? 'bg-[var(--brand-tint)] text-[var(--brand-primary)]'
      : tone === 'accent'
        ? 'bg-[var(--brand-accent-tint)] text-[var(--brand-accent)]'
        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]';

  return (
    <div className="bg-[var(--bg-surface)] p-5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs sm:text-[13px] font-medium text-[var(--ink-muted)]">{label}</p>
        <p className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[var(--ink-primary)] mt-1">
          {value}
        </p>
      </div>
      <div className={`w-11 h-11 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${iconStyle}`}>
        {icon}
      </div>
    </div>
  );
}
