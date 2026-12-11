'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { Bell, BookOpen, GraduationCap, Inbox, Menu, User, Users } from 'lucide-react';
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

  const RoleIcon =
    user?.role === 'teacher' ? BookOpen : user?.role === 'parent' ? Users : GraduationCap;

  return (
    <header className="bg-[var(--color-surface)]/95 backdrop-blur-md border-b border-[var(--color-border)] px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          data-testid="sidebar-toggle-btn"
          onClick={toggleSidebar}
          className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors shrink-0"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--color-muted)] truncate">
            {getGreeting()}
          </p>
          <h2 className="text-sm sm:text-lg font-extrabold text-[var(--color-ink)] truncate">
            {user?.name ? `${user.name}` : 'SelfMOOC'}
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
            className="relative min-w-[42px] min-h-[42px] p-2 bg-[var(--color-surface)] text-slate-700 rounded-xl hover:bg-slate-50 transition-colors border border-[var(--color-border)] flex items-center justify-center"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-rose-600 border-2 border-white rounded-full flex items-center justify-center text-[10px] text-white font-black">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              data-testid="notification-dropdown"
              className="fixed sm:absolute inset-x-4 sm:inset-x-auto sm:right-0 top-16 sm:top-auto sm:mt-3 sm:w-96 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-xl overflow-hidden z-50"
            >
              <div className="p-4 border-b border-[var(--color-border)] bg-slate-50 flex justify-between items-center">
                <h3 className="text-base font-black text-[var(--color-ink)] whitespace-nowrap">
                  Thông báo
                </h3>
                <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg font-bold">
                  {unreadCount} mới
                </span>
              </div>

              <div className="max-h-[60dvh] sm:max-h-[400px] overflow-y-auto custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-[var(--color-muted)] font-bold flex flex-col items-center gap-2">
                    <Inbox className="w-8 h-8 text-slate-300" />
                    <span>Chưa có thông báo nào</span>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => handleNotifClick(n)}
                        className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors ${
                          !n.is_read ? 'bg-blue-50/50' : 'bg-white'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h4
                            className={`text-sm ${
                              !n.is_read ? 'font-bold text-slate-900' : 'font-semibold text-slate-500'
                            }`}
                          >
                            {n.title}
                          </h4>
                          {!n.is_read && (
                            <span className="w-2 h-2 bg-rose-600 rounded-full mt-1.5 shrink-0" />
                          )}
                        </div>
                        <p
                          className={`text-xs sm:text-sm line-clamp-2 leading-relaxed ${
                            !n.is_read ? 'text-slate-600 font-medium' : 'text-slate-400'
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
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-blue-600 rounded-full p-0.5 shadow-xs hover:bg-blue-700 transition-colors">
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-blue-600 overflow-hidden">
              {user?.avatar_url ? (
                <Image
                  src={user.avatar_url}
                  alt="avatar"
                  width={44}
                  height={44}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              ) : user ? (
                <RoleIcon className="w-5 h-5" />
              ) : (
                <User className="w-5 h-5" />
              )}
            </div>
          </div>
        </Link>
      </div>
    </header>
  );
}
