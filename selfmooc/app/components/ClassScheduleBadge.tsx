'use client';

import { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { getClassScheduleAction } from '@/modules/classes/controller/schedule.action';
import type { ScheduleItemDTO } from '@/lib/types';

export default function ClassScheduleBadge({ classId }: { classId: number }) {
  const [schedules, setSchedules] = useState<ScheduleItemDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getClassScheduleAction(classId).then((res) => {
      if (cancelled) return;
      if (res.success) setSchedules(res.data);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [classId]);

  if (isLoading) {
    return (
      <div className="flex gap-2 animate-pulse">
        <div className="h-6 w-24 bg-[var(--bg-subtle)] rounded-[var(--radius-sm)]" />
      </div>
    );
  }

  if (schedules.length === 0) {
    return (
      <div className="flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1.5 bg-[var(--bg-subtle)] text-[var(--ink-muted)] text-xs font-medium px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)]">
          <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>Chưa xếp lịch</span>
        </span>
      </div>
    );
  }

  const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  const formatTimeSafely = (timeStr: string | null | undefined) => {
    if (!timeStr) return '--:--';
    if (typeof timeStr === 'string') return timeStr.substring(0, 5);
    return String(timeStr);
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {schedules.map((s) => (
        <span
          key={s.schedule_id}
          className="inline-flex items-center gap-1.5 bg-[var(--brand-tint)] text-[var(--brand-primary)] text-xs font-medium px-2.5 py-1 rounded-[var(--radius-sm)] tabular-nums"
          title={`Phòng: ${s.room || 'Chưa xếp'}`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>
            {days[s.day_of_week - 1]} ({formatTimeSafely(s.start_time)} - {formatTimeSafely(s.end_time)})
          </span>
        </span>
      ))}
    </div>
  );
}