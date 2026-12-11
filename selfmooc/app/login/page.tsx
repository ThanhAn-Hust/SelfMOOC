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
  Rocket,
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
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-[var(--color-surface)] p-6 sm:p-10 rounded-3xl shadow-xl border border-[var(--color-border)]">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 mb-1">
            <Rocket className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)]">
            {mode === 'login' ? 'Đăng nhập SelfMOOC' : 'Tạo tài khoản'}
          </h1>
          <p className="text-sm sm:text-base font-medium text-[var(--color-muted)]">
            {mode === 'login'
              ? 'Chọn vai trò và nhập thông tin đăng nhập của bạn.'
              : 'Dành cho Giảng viên và Phụ huynh.'}
          </p>
        </div>

        <div className="flex justify-between gap-2 bg-slate-100 p-1.5 rounded-2xl">
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setErrorMsg('');
              }}
              className={`flex-1 flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-colors ${
                role === 'student'
                  ? 'bg-amber-400 text-amber-950 shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <GraduationCap className="w-5 h-5 mb-1" />
              <span className="text-xs sm:text-sm font-bold whitespace-nowrap">Học sinh</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRole('teacher');
              setErrorMsg('');
            }}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-colors ${
              role === 'teacher'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-5 h-5 mb-1" />
            <span className="text-xs sm:text-sm font-bold whitespace-nowrap">Giáo viên</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('parent');
              setErrorMsg('');
            }}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-colors ${
              role === 'parent'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-5 h-5 mb-1" />
            <span className="text-xs sm:text-sm font-bold whitespace-nowrap">Phụ huynh</span>
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <input type="hidden" name="role" value={role} />

          {mode === 'register' && (
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-1.5">
                <User className="w-4 h-4 text-slate-500" />
                Họ và tên
              </label>
              <input
                name="name"
                type="text"
                className="w-full px-4 py-3 text-base border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-600 placeholder-slate-400"
                placeholder="Nhập họ và tên..."
              />
            </div>
          )}

          {role === 'student' && mode === 'login' ? (
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-1.5">
                <BadgeCheck className="w-4 h-4 text-slate-500" />
                Mã học sinh (ID)
              </label>
              <input
                name="student_code"
                type="text"
                className="w-full px-4 py-3 text-base font-bold text-slate-900 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-600 placeholder-slate-400"
                placeholder="VD: HS2026..."
              />
            </div>
          ) : (
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-1.5">
                <Mail className="w-4 h-4 text-slate-500" />
                Địa chỉ email
              </label>
              <input
                name="email"
                type="text"
                className="w-full px-4 py-3 text-base font-bold text-slate-900 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-600 placeholder-slate-400"
                placeholder="name@example.com"
              />
            </div>
          )}

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-1.5">
              <KeyRound className="w-4 h-4 text-slate-500" />
              Mật khẩu
            </label>
            <input
              name="password_raw"
              type="password"
              className="w-full px-4 py-3 text-base font-bold text-slate-900 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-600 placeholder-slate-400 tracking-widest"
              placeholder="••••••••"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-1.5">
                <KeyRound className="w-4 h-4 text-slate-500" />
                Xác nhận mật khẩu
              </label>
              <input
                name="confirm_password_raw"
                type="password"
                className="w-full px-4 py-3 text-base font-bold text-slate-900 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-600 placeholder-slate-400 tracking-widest"
                placeholder="Nhập lại mật khẩu..."
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-sm font-bold flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full min-h-[48px] py-3.5 px-4 text-base font-extrabold text-white rounded-2xl transition-colors flex items-center justify-center gap-2 ${
                isLoading
                  ? 'bg-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-blue-600 hover:bg-blue-700 shadow-[0_4px_0_rgb(29,78,216)] active:translate-y-[2px]'
              }`}
            >
              <span>
                {isLoading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
              </span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </form>

        <div className="text-center pt-4 border-t border-slate-100">
          <p className="text-sm font-medium text-slate-600">
            {mode === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
            <button
              type="button"
              onClick={toggleMode}
              className="font-bold text-blue-600 hover:text-blue-700 transition-colors underline underline-offset-4"
            >
              {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
