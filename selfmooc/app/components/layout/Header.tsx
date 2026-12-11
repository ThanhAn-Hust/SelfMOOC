'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import {
  getMyNotificationsAction,
  markAsReadAction,
} from '@/modules/notifications/notification.action';
import type { AuthUser } from '@/lib/auth';
import type { NotificationDTO } from '@/lib/types';
import { useSidebar } from './SidebarContext';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export default function Header({ user }: { user?: AuthUser | null }) {
  const { toggleSidebar } = useSidebar();
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getMyNotificationsAction().then((res) => {
      if (!cancelled && res.success) {
        setNotifications(res.data as unknown as NotificationDTO[]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!showNotifs) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNotifs(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNotifs]);

  const handleNotifClick = async (notif: NotificationDTO) => {
    if (!notif.is_read) {
      const res = await markAsReadAction(notif._id);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, is_read: true } : n))
        );
      }
    }
  };

  return (
    <header className="bg-white/90 backdrop-blur-md border-b-4 border-sky-100 px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          data-testid="sidebar-toggle-btn"
          onClick={toggleSidebar}
          className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-sky-50 text-sky-600 hover:bg-sky-100 transition-colors font-black text-xl shrink-0"
          aria-label="Mở menu điều hướng"
        >
          ☰
        </button>

        <span className="text-xl sm:text-3xl shrink-0 hidden sm:inline">👋</span>
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider truncate">
            {getGreeting()}
          </p>
          <h2 className="text-sm sm:text-xl font-extrabold text-gray-800 truncate">
            {user?.name ? `${user.name} ơi!` : 'Nhà thám hiểm ơi!'}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            data-testid="notification-bell-btn"
            onClick={() => setShowNotifs((prev) => !prev)}
            aria-label="Thông báo"
            aria-expanded={showNotifs}
            className="relative min-w-[42px] min-h-[42px] p-2 bg-white text-amber-500 rounded-xl hover:bg-gray-50 transition-all border-2 border-gray-100 shadow-sm flex items-center justify-center"
          >
            <span className="text-lg sm:text-xl">🔔</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-rose-500 border-2 border-white rounded-full flex items-center justify-center text-[10px] text-white font-black shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              data-testid="notification-dropdown"
              className="fixed sm:absolute inset-x-4 sm:inset-x-auto sm:right-0 top-16 sm:top-auto sm:mt-3 sm:w-96 bg-white border-2 border-sky-100 rounded-2xl shadow-xl overflow-hidden z-50"
            >
              <div className="p-4 border-b border-sky-100 bg-sky-50/70 flex justify-between items-center">
                <h3 className="text-base font-black text-gray-800 whitespace-nowrap">Thông báo</h3>
                <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-1 rounded-lg font-bold">
                  {unreadCount} mới
                </span>
              </div>

              <div className="max-h-[60dvh] sm:max-h-[400px] overflow-y-auto custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-gray-400 font-bold">
                    <span className="text-3xl block mb-2">📭</span>
                    Chưa có thông báo nào
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => handleNotifClick(n)}
                        className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                          !n.is_read ? 'bg-sky-50/60' : 'bg-white'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h4
                            className={`text-sm ${
                              !n.is_read ? 'font-bold text-gray-800' : 'font-semibold text-gray-500'
                            }`}
                          >
                            {n.title}
                          </h4>
                          {!n.is_read && (
                            <span className="w-2.5 h-2.5 bg-rose-500 rounded-full mt-1 shrink-0" />
                          )}
                        </div>
                        <p
                          className={`text-xs sm:text-sm line-clamp-2 leading-relaxed ${
                            !n.is_read ? 'text-gray-600 font-medium' : 'text-gray-400'
                          }`}
                        >
                          {n.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <Link href="/profile" aria-label="Hồ sơ cá nhân">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-tr from-sky-400 to-blue-500 rounded-full p-0.5 sm:p-1 shadow-md hover:shadow-lg transition-shadow">
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-lg sm:text-2xl overflow-hidden border-2 border-white">
              {user?.avatar_url ? (
                <Image
                  src={user.avatar_url}
                  alt="avatar"
                  width={48}
                  height={48}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{user?.role === 'teacher' ? '👩‍🏫' : user?.role === 'parent' ? '👨‍👩‍👧' : '🦊'}</span>
              )}
            </div>
          </div>
        </Link>
      </div>
    </header>
  );
}
