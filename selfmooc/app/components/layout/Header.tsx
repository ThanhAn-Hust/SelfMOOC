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
    <header className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          data-testid="sidebar-toggle-btn"
          onClick={toggleSidebar}
          className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:bg-[var(--border-subtle)] transition-colors duration-150 ease-out shrink-0"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" strokeWidth={1.75} />
        </button>

        <div className="min-w-0">
          <p className="text-xs text-[var(--ink-muted)] truncate">{getGreeting()}</p>
          <p className="text-sm sm:text-[15px] font-semibold text-[var(--ink-primary)] truncate">
            {user?.name ? user.name : 'SelfMOOC'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            data-testid="notification-bell-btn"
            onClick={() => setShowNotifs((prev) => !prev)}
            aria-label="Thông báo"
            aria-expanded={showNotifs}
            className="relative min-w-[40px] min-h-[40px] p-2 bg-[var(--bg-surface)] text-[var(--ink-secondary)] rounded-[var(--radius-md)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 ease-out border border-[var(--border-subtle)] flex items-center justify-center"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[var(--brand-accent)] border-2 border-[var(--bg-surface)] rounded-full flex items-center justify-center text-[10px] font-mono tabular-nums text-white font-semibold">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              data-testid="notification-dropdown"
              className="fixed sm:absolute inset-x-4 sm:inset-x-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] shadow-lg overflow-hidden z-50"
            >
              <div className="p-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 flex justify-between items-center">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                  Thông báo
                </h3>
                <span className="text-xs font-mono tabular-nums bg-[var(--brand-tint)] text-[var(--brand-primary)] px-2 py-0.5 rounded-[var(--radius-sm)] font-medium">
                  {unreadCount} mới
                </span>
              </div>

              <div className="max-h-[60dvh] sm:max-h-[380px] overflow-y-auto custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-[var(--ink-muted)] text-sm font-medium flex flex-col items-center gap-2">
                    <Inbox className="w-7 h-7 text-[var(--border-strong)]" strokeWidth={1.75} />
                    <span>Chưa có thông báo nào</span>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => handleNotifClick(n)}
                        className={`p-3.5 hover:bg-[var(--bg-canvas)] cursor-pointer transition-colors duration-150 ease-out ${
                          !n.is_read ? 'bg-[var(--brand-tint)]/40' : 'bg-[var(--bg-surface)]'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h4
                            className={`text-sm ${
                              !n.is_read
                                ? 'font-semibold text-[var(--ink-primary)]'
                                : 'font-medium text-[var(--ink-secondary)]'
                            }`}
                          >
                            {n.title}
                          </h4>
                          {!n.is_read && (
                            <span className="w-2 h-2 bg-[var(--brand-accent)] rounded-full mt-1.5 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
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
          <div className="w-10 h-10 rounded-full border border-[var(--border-strong)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center overflow-hidden hover:border-[var(--brand-primary)] transition-colors duration-150 ease-out">
            {user?.avatar_url ? (
              <Image
                src={user.avatar_url}
                alt="avatar"
                width={40}
                height={40}
                unoptimized
                className="w-full h-full object-cover"
              />
            ) : user ? (
              <RoleIcon className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
          </div>
        </Link>
      </div>
    </header>
  );
}
