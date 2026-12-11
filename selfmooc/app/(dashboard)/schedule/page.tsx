'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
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
const DAY_BADGE_CLASSES = [
  'bg-sky-500 text-white',
  'bg-lime-500 text-white',
  'bg-amber-300 text-slate-800',
  'bg-orange-500 text-white',
  'bg-rose-500 text-white',
];

function getDefaultDay(): number {
  const jsDay = new Date().getDay(); // 0 Sun .. 6 Sat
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
      <div className="min-h-[60vh] flex items-center justify-center bg-sky-100 rounded-3xl font-bold text-sky-700 p-6">
        Đang chuẩn bị bảng vẽ... ✏️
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
    <div className="min-h-full bg-sky-100/80 p-2 sm:p-4 rounded-3xl sm:rounded-[2.5rem]">
      <div className="w-full bg-white rounded-3xl sm:rounded-[2rem] p-4 sm:p-6 lg:p-8 shadow-lg border-4 border-white/60">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            {displayInfo?.viewingAsChild && (
              <button
                type="button"
                onClick={() => router.back()}
                className="min-h-[40px] px-4 py-2 bg-sky-50 border-2 border-sky-400 text-sky-600 rounded-xl font-bold text-sm hover:bg-sky-100 transition-colors shrink-0"
              >
                ⬅ Quay lại
              </button>
            )}
            <div>
              <h1 className="text-2xl sm:text-4xl font-black text-sky-500 uppercase tracking-tight">
                Thời khóa biểu
              </h1>
              {(displayInfo?.role === 'student' || displayInfo?.viewingAsChild) && (
                <p className="text-sm sm:text-base font-bold text-gray-500 mt-1">
                  Học sinh:{' '}
                  <span className="text-sky-600">{displayInfo.studentName}</span>
                  {' | '}Lớp:{' '}
                  <span className="underline decoration-dotted text-sky-600">
                    {displayInfo.className}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* MOBILE VIEW (< md): Day Pill Selector + Stacked Morning/Afternoon */}
        <div className="md:hidden space-y-4">
          <div className="grid grid-cols-5 gap-1.5">
            {DAYS.map((day, idx) => {
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[44px] rounded-2xl font-black text-sm transition-all ${
                    active
                      ? `${DAY_BADGE_CLASSES[idx]} shadow-md scale-[1.02]`
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {SHORT_DAYS[idx]}
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-4">
              <h2 className="font-black text-sky-700 text-sm uppercase tracking-wider mb-3">
                ☀️ Buổi sáng — {FULL_DAYS[selectedDay - 1]}
              </h2>
              {activeMorning.length === 0 ? (
                <p className="text-sm text-sky-500/80 font-semibold">Không có tiết học buổi sáng</p>
              ) : (
                <div className="space-y-2.5">
                  {activeMorning.map((item) => (
                    <div
                      key={item.schedule_id}
                      className="bg-white p-3 rounded-xl shadow-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-black text-gray-800 text-sm uppercase truncate">
                          {item.class_name}
                        </p>
                        {item.room && (
                          <p className="text-xs text-gray-500 font-semibold">Phòng: {item.room}</p>
                        )}
                      </div>
                      <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2.5 py-1 rounded-lg shrink-0">
                        {item.start_time?.slice(0, 5)} - {item.end_time?.slice(0, 5)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4">
              <h2 className="font-black text-rose-600 text-sm uppercase tracking-wider mb-3">
                🌤️ Buổi chiều — {FULL_DAYS[selectedDay - 1]}
              </h2>
              {activeAfternoon.length === 0 ? (
                <p className="text-sm text-rose-400 font-semibold">Không có tiết học buổi chiều</p>
              ) : (
                <div className="space-y-2.5">
                  {activeAfternoon.map((item) => (
                    <div
                      key={item.schedule_id}
                      className="bg-white p-3 rounded-xl shadow-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-black text-gray-800 text-sm uppercase truncate">
                          {item.class_name}
                        </p>
                        {item.room && (
                          <p className="text-xs text-gray-500 font-semibold">Phòng: {item.room}</p>
                        )}
                      </div>
                      <span className="text-xs font-bold text-rose-500 bg-rose-50 px-2.5 py-1 rounded-lg shrink-0">
                        {item.start_time?.slice(0, 5)} - {item.end_time?.slice(0, 5)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* DESKTOP/TABLET VIEW (md+): 5-Column Timetable Grid */}
        <div className="hidden md:block">
          <div className="grid grid-cols-[56px_repeat(5,minmax(0,1fr))] gap-3 mb-3">
            <div />
            {DAYS.map((d, i) => (
              <div
                key={d}
                className={`${DAY_BADGE_CLASSES[i]} h-12 rounded-full flex items-center justify-center font-black text-base shadow-sm`}
              >
                {FULL_DAYS[i]}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[56px_repeat(5,minmax(0,1fr))] gap-3 mb-3 min-h-[220px]">
            <div className="bg-sky-500 rounded-2xl flex items-center justify-center">
              <span className="text-white font-black text-lg tracking-widest [writing-mode:vertical-lr] rotate-180">
                SÁNG
              </span>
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
                  className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-2.5 space-y-2 overflow-y-auto"
                >
                  {morning.map((item) => (
                    <div
                      key={item.schedule_id}
                      className="bg-white p-2.5 rounded-xl shadow-xs text-center"
                    >
                      <div className="text-[11px] font-bold text-sky-500">
                        {item.start_time?.slice(0, 5)}
                      </div>
                      <div className="text-xs font-black text-gray-800 uppercase break-words">
                        {item.class_name}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-[56px_repeat(5,minmax(0,1fr))] gap-3 min-h-[220px]">
            <div className="bg-rose-400 rounded-2xl flex items-center justify-center">
              <span className="text-white font-black text-lg tracking-widest [writing-mode:vertical-lr] rotate-180">
                CHIỀU
              </span>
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
                  className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-2.5 space-y-2 overflow-y-auto"
                >
                  {afternoon.map((item) => (
                    <div
                      key={item.schedule_id}
                      className="bg-white p-2.5 rounded-xl shadow-xs text-center"
                    >
                      <div className="text-[11px] font-bold text-rose-400">
                        {item.start_time?.slice(0, 5)}
                      </div>
                      <div className="text-xs font-black text-gray-800 uppercase break-words">
                        {item.class_name}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex justify-between items-center opacity-60 text-sm">
          <span className="text-xl">📚 ✏️ ☁️</span>
          <span className="font-bold text-sky-500">#SelfMOOC</span>
        </div>
      </div>
    </div>
  );
}

export default function SchedulePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-bold text-sky-600">Đang tải...</div>}>
      <ScheduleContent />
    </Suspense>
  );
}
