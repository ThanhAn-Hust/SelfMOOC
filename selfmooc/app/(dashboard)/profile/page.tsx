'use client';

import Image from 'next/image';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, GraduationCap, KeyRound, Mail, User, Users } from 'lucide-react';
import { getProfileAction, updateProfileAction, requestOtpAction, changePasswordAction } from '@/modules/profile/controller/profile.action';

interface ProfileData {
  name?: string;
  email?: string;
  phone?: string | null;
  dob?: string | null;
  avatar_url?: string | null;
  student_code?: string;
  role?: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // State Form Thông tin
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  // State Form Đổi Pass
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [passMessage, setPassMessage] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const formPassRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    async function loadProfile() {
      const res = await getProfileAction();
      if (res.success) {
        if (res.data.dob) {
          const d = new Date(res.data.dob);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          res.data.dob = `${yyyy}-${mm}-${dd}`;
        }
        setProfile({ ...res.data, role: res.role }); 
      }
      setIsLoading(false);
    }
    loadProfile();
  }, []);

  // Xử lý Lưu thông tin
  const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage('');
    const dataObject = Object.fromEntries(new FormData(e.currentTarget).entries());
    const result = await updateProfileAction(dataObject);
    setMessage(result.message);
    setIsSaving(false);
  };

  // Xử lý Yêu cầu gửi OTP
  const handleRequestOtp = async () => {
    setPassMessage('⏳ Đang tạo mã...');
    const result = await requestOtpAction();
    if (result.success) {
      setIsOtpSent(true);
      setPassMessage(result.message);
    } else {
      setPassMessage(result.message);
    }
  };

  // Xử lý Submit Form Đổi Pass
  const handlePasswordSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsChangingPass(true);
    setPassMessage('');
    
    const formData = new FormData(e.currentTarget);
    const result = await changePasswordAction(formData);
    
    setPassMessage(result.message);
    if (result.success) {
      formPassRef.current?.reset(); // Xóa trắng ô nhập liệu
      setIsOtpSent(false); // Reset trạng thái OTP
    }
    setIsChangingPass(false);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto mt-10">
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-12 text-center text-sm text-[var(--ink-muted)]">
          Đang tải hồ sơ...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-10 space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="min-h-[40px] px-3.5 py-2 bg-[var(--bg-surface)] text-[var(--ink-secondary)] text-sm font-medium rounded-[var(--radius-md)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Quay lại</span>
      </button>

      <div>
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Hồ sơ cá nhân
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Quản lý thông tin tài khoản và bảo mật đăng nhập.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        <div className="w-full md:w-1/3 flex flex-col items-center bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-subtle)] md:sticky md:top-8">
          <div className="w-24 h-24 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-full flex items-center justify-center mb-4 border border-[var(--border-subtle)] overflow-hidden">
            {profile?.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.name || 'Avatar'}
                width={96}
                height={96}
                unoptimized
                className="w-full h-full object-cover"
              />
            ) : profile?.role === 'teacher' ? (
              <GraduationCap className="w-10 h-10" strokeWidth={1.75} />
            ) : profile?.role === 'parent' ? (
              <Users className="w-10 h-10" strokeWidth={1.75} />
            ) : (
              <User className="w-10 h-10" strokeWidth={1.75} />
            )}
          </div>
          <h2 className="text-lg font-semibold text-[var(--ink-primary)] text-center mb-1">
            {profile?.name}
          </h2>
          <p className="text-xs font-medium text-[var(--brand-primary)] bg-[var(--brand-tint)] px-3 py-1 rounded-full text-center">
            {profile?.role === 'student' && profile?.student_code
              ? `ID: ${profile.student_code}`
              : ({ teacher: 'Giáo viên', parent: 'Phụ huynh', student: 'Học sinh' }[
                  profile?.role as string
                ] || 'Thành viên')}
          </p>
        </div>

        <div className="w-full md:w-2/3 space-y-6">
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-6 sm:p-7 border border-[var(--border-subtle)]">
            <h3 className="text-base font-semibold text-[var(--ink-primary)] mb-5 flex items-center gap-2">
              <User className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Thông tin cơ bản</span>
            </h3>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  Họ và tên
                </label>
                <input
                  name="name"
                  defaultValue={profile?.name}
                  required
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  Email
                </label>
                <input
                  defaultValue={profile?.email}
                  disabled
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] bg-[var(--bg-subtle)] rounded-[var(--radius-md)] text-[var(--ink-muted)] cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                    Số điện thoại
                  </label>
                  <input
                    name="phone"
                    defaultValue={profile?.phone || ''}
                    disabled={profile?.role === 'student'}
                    className={
                      profile?.role === 'student'
                        ? 'w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] bg-[var(--bg-subtle)] rounded-[var(--radius-md)] text-[var(--ink-muted)] cursor-not-allowed'
                        : 'w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]'
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                    Ngày sinh
                  </label>
                  <input
                    type="date"
                    name="dob"
                    defaultValue={profile?.dob || ''}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
              </div>
              {message && (
                <div
                  className={`p-3 rounded-[var(--radius-md)] text-sm font-medium text-center ${
                    message.includes('thành công')
                      ? 'bg-emerald-50 text-[var(--status-success)] border border-emerald-200'
                      : 'bg-rose-50 text-[var(--status-danger)] border border-rose-200'
                  }`}
                >
                  {message}
                </div>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full min-h-[44px] px-4 py-2.5 text-sm font-medium text-white rounded-[var(--radius-md)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] transition-colors disabled:opacity-50"
              >
                {isSaving ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </form>
          </div>

          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-6 sm:p-7 border border-[var(--border-subtle)]">
            <h3 className="text-base font-semibold text-[var(--ink-primary)] mb-5 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Đổi mật khẩu</span>
            </h3>

            {(profile?.role === 'teacher' || profile?.role === 'parent') && !isOtpSent ? (
              <div className="space-y-4">
                <p className="text-sm text-[var(--ink-muted)]">
                  Để đảm bảo an toàn, hệ thống sẽ gửi mã xác nhận (OTP) về email của bạn.
                </p>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="w-full min-h-[44px] px-4 py-2.5 text-sm font-medium text-[var(--brand-primary)] bg-[var(--brand-tint)] border border-[var(--brand-primary)]/20 rounded-[var(--radius-md)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Mail className="w-4 h-4" strokeWidth={1.75} />
                  <span>Nhận mã xác nhận (OTP)</span>
                </button>
                {passMessage && (
                  <div className="p-3 rounded-[var(--radius-md)] text-sm font-medium bg-[var(--brand-tint)] text-[var(--brand-primary)]">
                    {passMessage}
                  </div>
                )}
              </div>
            ) : (
              <form ref={formPassRef} onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                    Mật khẩu hiện tại
                  </label>
                  <input
                    name="old_password"
                    type="password"
                    required
                    placeholder="Nhập mật khẩu hiện tại..."
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                      Mật khẩu mới
                    </label>
                    <input
                      name="new_password"
                      type="password"
                      required
                      minLength={6}
                      placeholder="Ít nhất 6 ký tự..."
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                      Nhập lại mật khẩu mới
                    </label>
                    <input
                      name="confirm_new_password"
                      type="password"
                      required
                      minLength={6}
                      placeholder="Nhập lại mật khẩu mới..."
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                </div>

                {(profile?.role === 'teacher' || profile?.role === 'parent') && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                      Mã xác nhận OTP (kiểm tra email)
                    </label>
                    <input
                      name="otp_code"
                      type="text"
                      required
                      placeholder="Nhập 6 chữ số..."
                      maxLength={6}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-center text-base tracking-widest font-mono border border-[var(--border-subtle)] bg-[var(--bg-canvas)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                )}

                {passMessage && (
                  <div
                    className={`p-3 rounded-[var(--radius-md)] text-sm font-medium text-center ${
                      passMessage.includes('thành công')
                        ? 'bg-emerald-50 text-[var(--status-success)] border border-emerald-200'
                        : 'bg-rose-50 text-[var(--status-danger)] border border-rose-200'
                    }`}
                  >
                    {passMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isChangingPass}
                  className="w-full min-h-[44px] px-4 py-2.5 text-sm font-medium text-white rounded-[var(--radius-md)] bg-[var(--status-danger)] hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isChangingPass ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}