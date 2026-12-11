'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-1 gap-6 sm:gap-8">
        {childrenStats.length > 0 ? (
          childrenStats.map((child) => (
            <div
              key={child.student_id}
              className="bg-white p-5 sm:p-8 rounded-3xl sm:rounded-[3rem] shadow-lg border-b-8 border-indigo-100 overflow-hidden relative"
            >
              <div className="relative z-10">
                <div className="flex items-center gap-4 sm:gap-6 mb-6 sm:mb-8">
                  <div className="w-14 h-14 sm:w-20 sm:h-20 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-2xl sm:rounded-3xl flex items-center justify-center text-white text-2xl sm:text-3xl font-black shadow-lg shrink-0">
                    {child.student_name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl sm:text-3xl font-black text-gray-800 truncate">
                      Học sinh: {child.student_name}
                    </h3>
                    <p className="text-indigo-600 font-bold tracking-wide text-sm sm:text-base">
                      Lớp: {child.class_name || 'Đã phân lớp'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                  <div className="bg-green-50 p-5 sm:p-6 rounded-3xl border-2 border-green-100">
                    <p className="text-green-600 font-bold uppercase text-xs mb-1">
                      Điểm trung bình
                    </p>
                    <h4 className="text-3xl sm:text-4xl font-black text-green-700">
                      {Number(child.avg_grade).toFixed(1)}
                    </h4>
                    <p className="text-green-600 text-sm mt-2 font-medium">
                      ✨ Đang tiến bộ rất tốt
                    </p>
                  </div>

                  <div className="bg-rose-50 p-5 sm:p-6 rounded-3xl border-2 border-rose-100">
                    <p className="text-rose-600 font-bold uppercase text-xs mb-1">Số buổi nghỉ</p>
                    <h4 className="text-3xl sm:text-4xl font-black text-rose-700">
                      {child.absences || 0}
                    </h4>
                    <p
                      className={`text-sm mt-2 font-medium ${
                        Number(child.absences) > 3 ? 'text-rose-600' : 'text-rose-400'
                      }`}
                    >
                      {Number(child.absences) > 3
                        ? '⚠️ Cần lưu ý chuyên cần'
                        : '✅ Chuyên cần ổn định'}
                    </p>
                  </div>

                  <div className="bg-blue-50 p-5 sm:p-6 rounded-3xl border-2 border-blue-100 flex flex-col justify-between">
                    <div>
                      <p className="text-blue-600 font-bold uppercase text-xs mb-1">
                        Trao đổi với GV
                      </p>
                      <p className="text-sm text-blue-700 font-semibold mt-1">
                        Liên hệ trực tiếp với giáo viên phụ trách
                      </p>
                    </div>
                    <Link
                      href="/chats"
                      className="text-blue-600 text-sm mt-3 font-bold hover:underline inline-flex items-center gap-1"
                    >
                      📩 Nhắn tin cho GV
                    </Link>
                  </div>
                </div>

                <div className="mt-6 sm:mt-8 pt-6 border-t-2 border-dashed border-gray-100 flex flex-col sm:flex-row gap-3 sm:gap-4">
                  <Link
                    href="/family"
                    className="min-h-[44px] px-6 py-3 bg-indigo-600 text-white font-bold rounded-2xl hover:shadow-md transition-all text-center flex items-center justify-center"
                  >
                    Xem chi tiết học tập
                  </Link>
                  <Link
                    href={`/schedule?studentId=${child.student_id}`}
                    className="min-h-[44px] px-6 py-3 bg-white border-2 border-indigo-600 text-indigo-600 font-bold rounded-2xl hover:bg-indigo-50 transition-all text-center flex items-center justify-center"
                  >
                    Xem lịch học của con
                  </Link>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-14 px-4 bg-white rounded-3xl shadow-xs border-4 border-dashed border-gray-100">
            <span className="text-5xl sm:text-6xl mb-4 block">👨‍👩‍👧‍👦</span>
            <p className="text-lg sm:text-2xl font-black text-gray-400">
              Bạn chưa liên kết tài khoản với con em mình.
            </p>
            <Link
              href="/family"
              className="mt-6 inline-flex items-center justify-center min-h-[44px] px-8 py-3 bg-indigo-500 text-white font-bold rounded-2xl hover:bg-indigo-600 transition-all shadow-lg"
            >
              Liên Kết Ngay
            </Link>
          </div>
        )}
      </div>

      <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-lg border-b-8 border-sky-100">
        <h3 className="text-xl sm:text-2xl font-black text-gray-800 mb-5 flex items-center gap-3">
          <span>🔔 Thông báo từ giáo viên</span>
        </h3>
        {notifications.length === 0 ? (
          <p className="text-sm font-semibold text-gray-400">Chưa có thông báo mới.</p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div key={n._id} className="p-4 bg-gray-50 rounded-2xl flex items-start gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-xl sm:text-2xl shrink-0">
                  📝
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-gray-800">{n.title}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{n.body}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
