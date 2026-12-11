'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, MapPin, Sun, Sunset } from 'lucide-react';
import { getMyWeeklyScheduleAction } from '@/modules/classes/controller/schedule.action';
import { getScheduleDisplayInfoAction } from '@/modules/classes/controller/dashboard.action';
import type { ScheduleItemDTO } from '@/lib/types';

interface DisplayInfo {
  className?: string;
  studentName?: string;
  role?: string;
  viewingAsChild?: boolean;
}

const DAYS = [1, 2, 3, 4, 5] as const;
const SHORT_DAYS = ['T2', 'T3', 'T4', 'T5', 'T6'];
const FULL_DAYS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu'];

function getDefaultDay(): number {
  const jsDay = new Date().getDay();
  return jsDay >= 1 && jsDay <= 5 ? jsDay : 1;
}

function ScheduleContent() {
  const [schedule, setSchedule] = useState<ScheduleItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [displayInfo, setDisplayInfo] = useState<DisplayInfo | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(getDefaultDay);
  const searchParams = useSearchParams();
  const router = useRouter();
  const studentIdParam = searchParams.get('studentId');
  const studentId = studentIdParam ? parseInt(studentIdParam, 10) : undefined;

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        const [scheduleRes, infoRes] = await Promise.all([
          getMyWeeklyScheduleAction(studentId),
          getScheduleDisplayInfoAction(studentId),
        ]);
        if (!cancelled) {
          if (scheduleRes.success) setSchedule(scheduleRes.data as ScheduleItemDTO[]);
          if (infoRes.success && infoRes.data) setDisplayInfo(infoRes.data);
        }
      } catch (err) {
        console.error('Lỗi:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [studentId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto min-h-[50vh] flex items-center justify-center bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] text-[var(--ink-muted)] text-sm font-medium p-6">
        Đang tải thời khóa biểu...
      </div>
    );
  }

  const activeDayData = schedule.filter((s) => s.day_of_week === selectedDay);
  const activeMorning = activeDayData.filter(
    (s) => parseInt(s.start_time?.split(':')[0] || '0', 10) < 12
  );
  const activeAfternoon = activeDayData.filter(
    (s) => parseInt(s.start_time?.split(':')[0] || '0', 10) >= 12
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          {displayInfo?.viewingAsChild && (
            <button
              type="button"
              onClick={() => router.back()}
              className="min-h-[40px] px-3.5 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-md)] font-medium text-sm hover:bg-[var(--bg-subtle)] transition-colors duration-150 ease-out inline-flex items-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>Quay lại</span>
            </button>
          )}
          <div>
            <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[var(--brand-primary)] shrink-0" strokeWidth={1.75} />
              <span>Thời khóa biểu</span>
            </h1>
            {(displayInfo?.role === 'student' || displayInfo?.viewingAsChild) && (
              <p className="text-sm text-[var(--ink-muted)] mt-1">
                Học sinh: <span className="font-medium text-[var(--ink-primary)]">{displayInfo.studentName}</span>
                {' · '}
                Lớp: <span className="font-medium text-[var(--brand-primary)]">{displayInfo.className}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE VIEW (< md) */}
      <div className="md:hidden space-y-4">
        <div className="grid grid-cols-5 gap-1.5 bg-[var(--bg-subtle)] p-1 rounded-[var(--radius-md)]">
          {DAYS.map((day, idx) => {
            const active = selectedDay === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`min-h-[42px] rounded-[var(--radius-sm)] font-medium text-sm transition-colors duration-150 ease-out ${
                  active
                    ? 'bg-[var(--brand-primary)] text-white'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                {SHORT_DAYS[idx]}
              </button>
            );
          })}
        </div>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="px-4 py-3 bg-[var(--brand-tint)]/60 border-b border-[var(--border-subtle)] flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)]">
            <Sun className="w-4 h-4" strokeWidth={1.75} />
            <span>Buổi sáng — {FULL_DAYS[selectedDay - 1]}</span>
          </div>
          {activeMorning.length === 0 ? (
            <p className="p-4 text-sm text-[var(--ink-muted)]">Không có tiết học buổi sáng</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {activeMorning.map((item) => (
                <div key={item.schedule_id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--ink-primary)] truncate">
                      {item.class_name}
                    </p>
                    {item.room && (
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Phòng {item.room}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-mono tabular-nums font-medium text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2.5 py-1 rounded-[var(--radius-sm)] shrink-0">
                    {item.start_time?.slice(0, 5)}–{item.end_time?.slice(0, 5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="px-4 py-3 bg-[var(--brand-accent-tint)]/70 border-b border-[var(--border-subtle)] flex items-center gap-2 text-sm font-semibold text-[var(--brand-accent)]">
            <Sunset className="w-4 h-4" strokeWidth={1.75} />
            <span>Buổi chiều — {FULL_DAYS[selectedDay - 1]}</span>
          </div>
          {activeAfternoon.length === 0 ? (
            <p className="p-4 text-sm text-[var(--ink-muted)]">Không có tiết học buổi chiều</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {activeAfternoon.map((item) => (
                <div key={item.schedule_id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--ink-primary)] truncate">
                      {item.class_name}
                    </p>
                    {item.room && (
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Phòng {item.room}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-mono tabular-nums font-medium text-[var(--brand-accent)] bg-[var(--brand-accent-tint)] px-2.5 py-1 rounded-[var(--radius-sm)] shrink-0">
                    {item.start_time?.slice(0, 5)}–{item.end_time?.slice(0, 5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* DESKTOP / TABLET VIEW (md+) */}
      <div className="hidden md:block bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] overflow-hidden">
        <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60">
          <div className="p-3 text-xs font-medium text-[var(--ink-muted)] flex items-center justify-center">
            Buổi
          </div>
          {DAYS.map((d, i) => (
            <div
              key={d}
              className="p-3.5 text-sm font-semibold text-[var(--ink-primary)] text-center border-l border-[var(--border-subtle)]"
            >
              {FULL_DAYS[i]}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] border-b border-[var(--border-subtle)] min-h-[200px]">
          <div className="bg-[var(--brand-tint)]/50 flex flex-col items-center justify-center gap-1 p-2 text-[var(--brand-primary)]">
            <Sun className="w-4 h-4" strokeWidth={1.75} />
            <span className="text-xs font-semibold">Sáng</span>
          </div>
          {DAYS.map((d) => {
            const morning = schedule.filter(
              (s) =>
                s.day_of_week === d &&
                parseInt(s.start_time?.split(':')[0] || '0', 10) < 12
            );
            return (
              <div
                key={`morning-${d}`}
                className="p-2.5 border-l border-[var(--border-subtle)] space-y-2"
              >
                {morning.map((item) => (
                  <div
                    key={item.schedule_id}
                    className="p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                  >
                    <p className="text-xs font-mono tabular-nums text-[var(--brand-primary)] font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" strokeWidth={1.75} />
                      {item.start_time?.slice(0, 5)}
                    </p>
                    <p className="text-[13px] font-semibold text-[var(--ink-primary)] mt-1 break-words">
                      {item.class_name}
                    </p>
                    {item.room && (
                      <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Phòng {item.room}</p>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] min-h-[200px]">
          <div className="bg-[var(--brand-accent-tint)]/50 flex flex-col items-center justify-center gap-1 p-2 text-[var(--brand-accent)]">
            <Sunset className="w-4 h-4" strokeWidth={1.75} />
            <span className="text-xs font-semibold">Chiều</span>
          </div>
          {DAYS.map((d) => {
            const afternoon = schedule.filter(
              (s) =>
                s.day_of_week === d &&
                parseInt(s.start_time?.split(':')[0] || '0', 10) >= 12
            );
            return (
              <div
                key={`afternoon-${d}`}
                className="p-2.5 border-l border-[var(--border-subtle)] space-y-2"
              >
                {afternoon.map((item) => (
                  <div
                    key={item.schedule_id}
                    className="p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                  >
                    <p className="text-xs font-mono tabular-nums text-[var(--brand-accent)] font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" strokeWidth={1.75} />
                      {item.start_time?.slice(0, 5)}
                    </p>
                    <p className="text-[13px] font-semibold text-[var(--ink-primary)] mt-1 break-words">
                      {item.class_name}
                    </p>
                    {item.room && (
                      <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Phòng {item.room}</p>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function SchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm font-medium text-[var(--ink-muted)]">
          Đang tải...
        </div>
      }
    >
      <ScheduleContent />
    </Suspense>
  );
}
