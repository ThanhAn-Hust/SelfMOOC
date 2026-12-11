'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <StatCard
          title="Điểm trung bình"
          value={stats?.avg_grade ? Number(stats.avg_grade).toFixed(1) : '0.0'}
          icon="⭐"
          color="bg-gradient-to-br from-yellow-400 to-orange-500"
        />
        <StatCard
          title="Đã xong"
          value={`${completedTasks}/${totalTasks}`}
          icon="✅"
          color="bg-gradient-to-br from-green-400 to-emerald-600"
        />
        <StatCard
          title="Nhiệm vụ mới"
          value={Math.max(0, totalTasks - completedTasks)}
          icon="🚀"
          color="bg-gradient-to-br from-blue-400 to-indigo-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 bg-white p-5 sm:p-8 rounded-3xl sm:rounded-[3rem] shadow-lg border-b-8 border-sky-100">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6 sm:mb-8">
            <h3 className="text-xl sm:text-2xl font-black text-gray-800 flex items-center gap-3">
              <span className="bg-blue-100 p-2.5 rounded-2xl text-2xl">📅</span>
              Lịch học hôm nay
            </h3>
            <Link
              href="/schedule"
              className="w-fit min-h-[40px] px-5 py-2 bg-blue-600 text-white rounded-2xl font-bold text-sm flex items-center hover:shadow-md transition-all"
            >
              Xem toàn bộ tuần
            </Link>
          </div>

          <div className="flex flex-col gap-3.5">
            {todaySchedule.length > 0 ? (
              todaySchedule.map((item) => (
                <div
                  key={item.schedule_id}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5 bg-gray-50 rounded-3xl border-2 border-transparent hover:border-sky-100 transition-all"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-sky-500 text-white rounded-2xl flex flex-col items-center justify-center shadow-sm shrink-0">
                      <span className="text-[10px] font-black uppercase opacity-80">Bắt đầu</span>
                      <span className="text-lg sm:text-xl font-black">
                        {item.start_time.slice(0, 5)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-lg sm:text-xl font-black text-gray-800 uppercase truncate">
                        {item.class_name}
                      </h4>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs sm:text-sm font-bold">
                        <span className="text-gray-500">📍 Phòng: {item.room}</span>
                        <span className="text-sky-600">
                          🕒 Kết thúc: {item.end_time.slice(0, 5)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/classes/${item.class_id}`}
                    className="min-h-[42px] px-5 py-2.5 bg-white text-sky-600 font-bold text-sm rounded-xl border-2 border-sky-500 hover:bg-sky-50 transition-colors flex items-center justify-center shrink-0"
                  >
                    Vào lớp
                  </Link>
                </div>
              ))
            ) : (
              <div className="text-center py-12 px-4 bg-gray-50 rounded-3xl border-4 border-dashed border-gray-200">
                <span className="text-5xl block mb-3">😎</span>
                <p className="text-lg font-black text-gray-400">
                  Hôm nay bạn được nghỉ! Tận hưởng thôi!
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-6 sm:p-8 rounded-3xl text-white shadow-lg">
            <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
              <span>🎮</span> Thử thách ôn tập
            </h3>
            <p className="text-white/85 text-sm mb-5 font-medium">
              Làm chủ kiến thức bằng cách luyện tập bài tập mỗi ngày!
            </p>
            <Link
              href="/classes"
              className="w-full min-h-[44px] py-3 bg-white text-purple-600 font-black rounded-2xl hover:scale-[1.02] transition-transform shadow-md flex items-center justify-center"
            >
              VÀO LỚP HỌC
            </Link>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-md border-2 border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>📢</span> Thông báo mới
            </h3>
            {notifications.length === 0 ? (
              <p className="text-sm text-gray-400 font-semibold">Chưa có thông báo mới.</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className="p-3.5 bg-blue-50 rounded-2xl border-l-4 border-blue-400"
                  >
                    <p className="text-sm font-bold text-blue-900 line-clamp-1">{n.title}</p>
                    <p className="text-xs text-blue-700 line-clamp-2 mt-0.5">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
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
      className={`${color} p-6 sm:p-8 rounded-3xl text-white shadow-lg transition-transform hover:-translate-y-1`}
    >
      <div className="flex justify-between items-center gap-3">
        <div>
          <p className="text-white/85 font-bold uppercase text-xs tracking-widest mb-1">{title}</p>
          <h4 className="text-3xl sm:text-5xl font-black">{value}</h4>
        </div>
        <span className="text-3xl sm:text-5xl bg-black/10 p-3 sm:p-4 rounded-2xl sm:rounded-3xl shrink-0">
          {icon}
        </span>
      </div>
    </div>
  );
}
