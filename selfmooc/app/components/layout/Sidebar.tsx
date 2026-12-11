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
  Rocket,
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
    { name: 'Bảng Của Tớ', icon: Home, path: '/' },
    { name: 'Lớp học', icon: BookOpen, path: '/classes' },
    { name: 'Lịch Học', icon: Calendar, path: '/schedule' },
    { name: 'Nhật Ký', icon: FileText, path: '/diary' },
    { name: 'Hồ Sơ', icon: User, path: '/profile' },
  ],
  teacher: [
    { name: 'Trang chủ', icon: Home, path: '/' },
    { name: 'Lớp Học', icon: School, path: '/classes' },
    { name: 'Lịch Dạy', icon: Calendar, path: '/schedule' },
    { name: 'Khóa Học', icon: BookOpen, path: '/courses' },
    { name: 'Chấm Bài', icon: CheckSquare, path: '/grading' },
    { name: 'Nhắn tin', icon: MessageSquare, path: '/chats' },
    { name: 'Hồ Sơ', icon: User, path: '/profile' },
  ],
  parent: [
    { name: 'Tổng Quan', icon: Home, path: '/' },
    { name: 'Gia Đình', icon: Users, path: '/family' },
    { name: 'Nhắn Tin', icon: MessageSquare, path: '/chats' },
    { name: 'Hồ Sơ', icon: User, path: '/profile' },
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
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
        />
      )}

      <aside
        data-testid="main-sidebar"
        className={`
          fixed lg:static inset-y-0 left-0 z-50 h-dvh lg:h-auto
          bg-[var(--color-surface)] border-r border-[var(--color-border)] flex flex-col p-4 shadow-sm
          transition-transform duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}
          w-64
        `}
      >
        <div className="flex flex-col items-center justify-center gap-1 mb-6 mt-2 relative">
          <div className="flex items-center gap-2 text-blue-600">
            <Rocket className="w-6 h-6 shrink-0" />
            {!isCollapsed && (
              <h1 className="text-xl font-extrabold text-[var(--color-ink)]">SelfMOOC</h1>
            )}
          </div>

          {!isCollapsed && (
            <span className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-full mt-1">
              {ROLE_NAMES[role]}
            </span>
          )}

          <button
            type="button"
            onClick={closeMobile}
            className="lg:hidden absolute -top-1 -right-1 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={toggleSidebar}
          className="hidden lg:flex items-center justify-center gap-1.5 mb-4 py-2 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
          title={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu nhỏ thanh điều hướng'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Thu gọn</span>
            </>
          )}
        </button>

        <nav className="flex-1 space-y-1.5 overflow-y-auto custom-scrollbar">
          {currentMenu.map((item) => {
            const isActive = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link key={item.path} href={item.path} onClick={closeMobile} title={item.name}>
                <div
                  className={`flex items-center gap-3 px-3.5 py-3 min-h-[44px] rounded-2xl font-bold transition-colors ${
                    isCollapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  {!isCollapsed && <span className="text-sm sm:text-base truncate">{item.name}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-[var(--color-border)]">
          <button
            type="button"
            onClick={handleLogout}
            title="Thoát ra"
            className={`flex w-full items-center justify-center gap-2 px-3 py-3 min-h-[44px] bg-rose-50 text-rose-600 font-bold rounded-2xl hover:bg-rose-100 transition-colors ${
              isCollapsed ? 'px-0' : ''
            }`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!isCollapsed && <span className="truncate">Thoát ra</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
