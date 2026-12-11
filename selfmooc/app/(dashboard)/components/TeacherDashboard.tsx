'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <StatCard
          title="Lớp đang dạy"
          value={stats?.total_classes || 0}
          icon="🏫"
          color="bg-blue-500"
        />
        <StatCard
          title="Tổng học sinh"
          value={stats?.total_students || 0}
          icon="👥"
          color="bg-purple-500"
        />
        <StatCard
          title="Bài cần chấm"
          value={stats?.pending_grades || 0}
          icon="⏳"
          color="bg-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border-b-4 border-sky-100">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-lg sm:text-xl font-bold text-gray-800 flex items-center gap-2">
              <span>📅</span> Lịch dạy hôm nay
            </h3>
            <Link href="/schedule" className="text-sm font-bold text-blue-600 hover:underline">
              Xem toàn tuần
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {todaySchedule.length > 0 ? (
              todaySchedule.map((item) => (
                <div
                  key={item.schedule_id}
                  className="flex items-center gap-3 sm:gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100"
                >
                  <div className="w-14 text-center font-black text-sky-600 shrink-0">
                    {item.start_time.slice(0, 5)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-gray-800 uppercase truncate">{item.class_name}</p>
                    <p className="text-xs text-gray-500 font-bold">📍 Phòng: {item.room}</p>
                  </div>
                  <span className="text-[10px] font-black bg-sky-100 text-sky-600 px-2.5 py-1 rounded-lg shrink-0">
                    LIVE
                  </span>
                </div>
              ))
            ) : (
              <p className="text-gray-400 text-center py-10 font-bold">
                Hôm nay bạn không có lịch dạy nào.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border-b-4 border-purple-100">
          <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span>⚡ Thao tác nhanh</span>
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Link
              href="/classes"
              className="p-4 bg-blue-50 text-blue-600 font-bold rounded-2xl hover:bg-blue-100 transition-all flex flex-col items-center gap-2 text-center"
            >
              <span className="text-3xl">🏫</span>
              <span className="text-sm sm:text-base">Quản Lý Lớp</span>
            </Link>
            <Link
              href="/courses"
              className="p-4 bg-purple-50 text-purple-600 font-bold rounded-2xl hover:bg-purple-100 transition-all flex flex-col items-center gap-2 text-center"
            >
              <span className="text-3xl">🗂️</span>
              <span className="text-sm sm:text-base">Ngân Hàng Đề</span>
            </Link>
            <Link
              href="/grading"
              className="p-4 bg-green-50 text-green-600 font-bold rounded-2xl hover:bg-green-100 transition-all flex flex-col items-center gap-2 text-center"
            >
              <span className="text-3xl">✅</span>
              <span className="text-sm sm:text-base">Chấm Bài</span>
            </Link>
            <Link
              href="/schedule"
              className="p-4 bg-rose-50 text-rose-600 font-bold rounded-2xl hover:bg-rose-100 transition-all flex flex-col items-center gap-2 text-center"
            >
              <span className="text-3xl">📅</span>
              <span className="text-sm sm:text-base">Lịch Dạy</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  icon: string;
  color: string;
}) {
  return (
    <div
      className={`${color} p-6 rounded-3xl text-white shadow-lg transition-transform hover:-translate-y-1`}
    >
      <div className="flex justify-between items-start gap-3">
        <div>
          <p className="text-white/85 font-bold uppercase text-xs tracking-wider mb-1">{title}</p>
          <h4 className="text-3xl sm:text-4xl font-black">{value}</h4>
        </div>
        <span className="text-3xl sm:text-4xl bg-white/20 p-2.5 rounded-2xl shrink-0">
          {icon}
        </span>
      </div>
    </div>
  );
}
