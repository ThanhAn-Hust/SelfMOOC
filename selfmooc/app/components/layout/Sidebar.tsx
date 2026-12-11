'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  LogOut,
  MessageSquare,
  School,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { logoutAction } from '@/modules/auth/controller/auth.action';
import { useSidebar } from './SidebarContext';

interface MenuItem {
  name: string;
  icon: LucideIcon;
  path: string;
}

const MENUS: Record<'student' | 'teacher' | 'parent', MenuItem[]> = {
  student: [
    { name: 'Tổng quan', icon: Home, path: '/' },
    { name: 'Lớp học', icon: BookOpen, path: '/classes' },
    { name: 'Lịch học', icon: Calendar, path: '/schedule' },
    { name: 'Nhật ký', icon: FileText, path: '/diary' },
    { name: 'Hồ sơ', icon: User, path: '/profile' },
  ],
  teacher: [
    { name: 'Trang chủ', icon: Home, path: '/' },
    { name: 'Lớp học', icon: School, path: '/classes' },
    { name: 'Lịch dạy', icon: Calendar, path: '/schedule' },
    { name: 'Khóa học', icon: BookOpen, path: '/courses' },
    { name: 'Chấm bài', icon: CheckSquare, path: '/grading' },
    { name: 'Nhắn tin', icon: MessageSquare, path: '/chats' },
    { name: 'Hồ sơ', icon: User, path: '/profile' },
  ],
  parent: [
    { name: 'Tổng quan', icon: Home, path: '/' },
    { name: 'Gia đình', icon: Users, path: '/family' },
    { name: 'Nhắn tin', icon: MessageSquare, path: '/chats' },
    { name: 'Hồ sơ', icon: User, path: '/profile' },
  ],
};

const ROLE_NAMES = {
  student: 'Học sinh',
  teacher: 'Giáo viên',
  parent: 'Phụ huynh',
};

export default function Sidebar({ role = 'student' }: { role?: 'student' | 'teacher' | 'parent' }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobileOpen, isCollapsed, closeMobile, toggleSidebar } = useSidebar();
  const currentMenu = MENUS[role] || MENUS.student;

  useEffect(() => {
    if (!isMobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileOpen]);

  const handleLogout = async () => {
    await logoutAction();
    router.push('/login');
    router.refresh();
  };

  return (
    <>
      {isMobileOpen && (
        <div
          data-testid="sidebar-backdrop"
          onClick={closeMobile}
          className="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity duration-150 ease-out"
        />
      )}

      <aside
        data-testid="main-sidebar"
        className={`
          fixed lg:static inset-y-0 left-0 z-50 h-dvh lg:h-auto
          bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col p-4
          transition-transform duration-150 ease-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCollapsed ? 'lg:w-20' : 'lg:w-60'}
          w-60 shrink-0
        `}
      >
        <div className="flex items-center justify-between gap-2 mb-5 mt-1">
          <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}>
            <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--brand-primary)] text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" strokeWidth={1.75} />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <span className="block text-base font-semibold tracking-tight text-[var(--ink-primary)] leading-tight">
                  SelfMOOC
                </span>
                <span className="inline-block bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-xs font-medium px-2 py-0.5 rounded-[var(--radius-sm)] mt-0.5">
                  {ROLE_NAMES[role]}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={closeMobile}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] rounded-[var(--radius-sm)]"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <button
          type="button"
          onClick={toggleSidebar}
          className="hidden lg:flex items-center justify-center gap-1.5 mb-4 py-1.5 px-2 bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] text-xs font-medium transition-colors duration-150 ease-out"
          title={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu nhỏ thanh điều hướng'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>Thu gọn</span>
            </>
          )}
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
          {currentMenu.map((item) => {
            const isActive = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link key={item.path} href={item.path} onClick={closeMobile} title={item.name}>
                <div
                  className={`flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-[var(--radius-md)] text-sm font-medium transition-colors duration-150 ease-out ${
                    isCollapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-[var(--brand-tint)] text-[var(--brand-primary)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className={`flex w-full items-center justify-center gap-2 px-3 py-2.5 min-h-[42px] text-[var(--status-danger)] text-sm font-medium rounded-[var(--radius-md)] hover:bg-rose-50 transition-colors duration-150 ease-out ${
              isCollapsed ? 'px-0' : ''
            }`}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
            {!isCollapsed && <span className="truncate">Đăng xuất</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
