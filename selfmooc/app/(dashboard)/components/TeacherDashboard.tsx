'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  Clock,
  MapPin,
  School,
  Users,
} from 'lucide-react';
import { getDashboardStatsAction } from '@/modules/classes/controller/dashboard.action';
import { getMyWeeklyScheduleAction } from '@/modules/classes/controller/schedule.action';
import type { ScheduleItemDTO } from '@/lib/types';

interface TeacherStats {
  total_classes?: string | number;
  total_students?: string | number;
  pending_grades?: string | number;
}

export default function TeacherDashboard() {
  const [stats, setStats] = useState<TeacherStats | null>(null);
  const [schedule, setSchedule] = useState<ScheduleItemDTO[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      const [statsRes, scheduleRes] = await Promise.all([
        getDashboardStatsAction(),
        getMyWeeklyScheduleAction(),
      ]);
      if (cancelled) return;
      if (statsRes.success && statsRes.data && !Array.isArray(statsRes.data)) {
        setStats(statsRes.data as TeacherStats);
      }
      if (scheduleRes.success) {
        setSchedule(scheduleRes.data as ScheduleItemDTO[]);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().getDay();
  const todaySchedule = schedule.filter((s) => s.day_of_week === today);
  const pendingGrades = Number(stats?.pending_grades || 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Lớp đang giảng dạy"
          value={stats?.total_classes || 0}
          icon={<School className="w-5 h-5" strokeWidth={1.75} />}
          tone="brand"
        />
        <StatCard
          label="Tổng học sinh"
          value={stats?.total_students || 0}
          icon={<Users className="w-5 h-5" strokeWidth={1.75} />}
          tone="neutral"
        />
        <StatCard
          label="Bài tự luận chờ chấm"
          value={pendingGrades}
          icon={<Clock className="w-5 h-5" strokeWidth={1.75} />}
          tone={pendingGrades > 0 ? 'accent' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink-primary)] flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Lịch dạy hôm nay</span>
            </h2>
            <Link
              href="/schedule"
              className="text-sm font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
            >
              <span>Xem cả tuần</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>

          {todaySchedule.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {todaySchedule.map((item) => (
                <div key={item.schedule_id} className="p-4 sm:p-5 flex items-center gap-4">
                  <div className="px-3 py-2 bg-[var(--bg-subtle)] rounded-[var(--radius-md)] font-mono tabular-nums text-sm font-semibold text-[var(--brand-primary)] shrink-0">
                    {item.start_time.slice(0, 5)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-medium text-[var(--ink-primary)] truncate">
                      {item.class_name}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Phòng {item.room || 'Chưa xếp'}
                    </p>
                  </div>
                  <Link
                    href={`/classes/${item.class_id}`}
                    className="min-h-[38px] px-3 py-1.5 bg-[var(--brand-tint)] text-[var(--brand-primary)] text-xs font-medium rounded-[var(--radius-sm)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors duration-150 ease-out shrink-0"
                  >
                    Chi tiết
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[var(--ink-muted)] text-center py-12 text-sm font-medium">
              Hôm nay bạn không có lịch dạy nào.
            </p>
          )}
        </section>

        <section className="bg-[var(--bg-surface)] p-5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)]">
          <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink-primary)] mb-4">
            Thao tác nhanh
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <QuickLink
              href="/classes"
              icon={<School className="w-5 h-5" strokeWidth={1.75} />}
              label="Quản lý lớp"
            />
            <QuickLink
              href="/courses"
              icon={<BookOpen className="w-5 h-5" strokeWidth={1.75} />}
              label="Ngân hàng đề"
            />
            <QuickLink
              href="/grading"
              icon={<CheckSquare className="w-5 h-5" strokeWidth={1.75} />}
              label="Chấm bài"
            />
            <QuickLink
              href="/schedule"
              icon={<Calendar className="w-5 h-5" strokeWidth={1.75} />}
              label="Lịch dạy"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="p-4 bg-[var(--bg-canvas)] hover:bg-[var(--brand-tint)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]/40 text-[var(--ink-primary)] hover:text-[var(--brand-primary)] font-medium rounded-[var(--radius-md)] transition-colors duration-150 ease-out flex flex-col items-center justify-center gap-2 text-center min-h-[92px]"
    >
      {icon}
      <span className="text-sm">{label}</span>
    </Link>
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
