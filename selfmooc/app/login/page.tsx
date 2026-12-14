'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  GraduationCap,
  KeyRound,
  Mail,
  User,
  Users,
} from 'lucide-react';
import { loginAction, registerAction } from '@/modules/auth/controller/auth.action';

type FormMode = 'login' | 'register';
type Role = 'student' | 'teacher' | 'parent';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<FormMode>('login');
  const [role, setRole] = useState<Role>('student');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleMode = () => {
    setErrorMsg('');
    if (mode === 'login') {
      setMode('register');
      setRole('teacher');
    } else {
      setMode('login');
      setRole('student');
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const dataObject = Object.fromEntries(formData.entries());

    try {
      const result =
        mode === 'login' ? await loginAction(dataObject) : await registerAction(dataObject);

      if (result?.success) {
        router.push('/');
        router.refresh();
      } else {
        setErrorMsg(result?.message || 'Có lỗi xảy ra, vui lòng thử lại.');
      }
    } catch (error) {
      console.error(error);
      setErrorMsg('Lỗi kết nối đến hệ thống!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] py-10 px-4 sm:px-6">
      <div className="max-w-md w-full space-y-6 bg-[var(--bg-surface)] p-6 sm:p-8 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[var(--brand-primary)] font-semibold text-sm">
            <BookOpen className="w-4 h-4" strokeWidth={1.75} />
            <span>SelfMOOC</span>
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            {mode === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản mới'}
          </h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            {mode === 'login'
              ? 'Chọn vai trò của bạn và nhập thông tin để tiếp tục.'
              : 'Dành cho Giảng viên và Phụ huynh.'}
          </p>
        </div>

        <div
          className={`grid gap-1.5 bg-[var(--bg-subtle)] p-1 rounded-[var(--radius-md)] ${
            mode === 'login' ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setErrorMsg('');
              }}
              className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2 py-2 rounded-[var(--radius-sm)] text-xs sm:text-sm font-medium transition-colors duration-150 ease-out ${
                role === 'student'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="whitespace-nowrap">Học sinh</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRole('teacher');
              setErrorMsg('');
            }}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2 py-2 rounded-[var(--radius-sm)] text-xs sm:text-sm font-medium transition-colors duration-150 ease-out ${
              role === 'teacher'
                ? 'bg-[var(--brand-primary)] text-white'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className="whitespace-nowrap">Giáo viên</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('parent');
              setErrorMsg('');
            }}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2 py-2 rounded-[var(--radius-sm)] text-xs sm:text-sm font-medium transition-colors duration-150 ease-out ${
              role === 'parent'
                ? 'bg-[var(--brand-primary)] text-white'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className="whitespace-nowrap">Phụ huynh</span>
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <input type="hidden" name="role" value={role} />

          {mode === 'register' && (
            <div>
              <label className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
                <User className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.75} />
                Họ và tên
              </label>
              <input
                name="name"
                type="text"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] placeholder:text-[var(--ink-muted)]"
                placeholder="Nhập họ và tên..."
              />
            </div>
          )}

          {role === 'student' && mode === 'login' ? (
            <div>
              <label className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
                <BadgeCheck className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.75} />
                Mã học sinh
              </label>
              <input
                name="student_code"
                type="text"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] placeholder:text-[var(--ink-muted)]"
                placeholder="VD: HS2026"
              />
            </div>
          ) : (
            <div>
              <label className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
                <Mail className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.75} />
                Địa chỉ email
              </label>
              <input
                name="email"
                type="text"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] placeholder:text-[var(--ink-muted)]"
                placeholder="name@example.com"
              />
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
              <KeyRound className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.75} />
              Mật khẩu
            </label>
            <input
              name="password_raw"
              type="password"
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] placeholder:text-[var(--ink-muted)]"
              placeholder="••••••••"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
                <KeyRound className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.75} />
                Xác nhận mật khẩu
              </label>
              <input
                name="confirm_password_raw"
                type="password"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] placeholder:text-[var(--ink-muted)]"
                placeholder="Nhập lại mật khẩu..."
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-[var(--status-danger)]/30 rounded-[var(--radius-md)] text-[var(--status-danger)] text-xs sm:text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full min-h-[44px] py-2.5 px-4 text-sm sm:text-base font-semibold text-white rounded-[var(--radius-md)] transition-colors duration-150 ease-out flex items-center justify-center gap-2 ${
                isLoading
                  ? 'bg-[var(--ink-muted)] cursor-not-allowed'
                  : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)]'
              }`}
            >
              <span>
                {isLoading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
              </span>
              {!isLoading && <ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
            </button>
          </div>
        </form>

        <div className="text-center pt-4 border-t border-[var(--border-subtle)]">
          <p className="text-sm text-[var(--ink-muted)]">
            {mode === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
            <button
              type="button"
              onClick={toggleMode}
              className="font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] transition-colors duration-150 ease-out underline underline-offset-4"
            >
              {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
