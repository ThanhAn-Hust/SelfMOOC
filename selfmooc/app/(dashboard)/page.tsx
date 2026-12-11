import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import ParentDashboard from './components/ParentDashboard';

export default async function DashboardPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Chào mừng trở lại, <span className="text-[var(--brand-primary)]">{user.name}</span>
        </h1>
        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          Tóm tắt lịch học, tiến độ và hoạt động của bạn trong ngày hôm nay.
        </p>
      </div>

      {user.role === 'teacher' && <TeacherDashboard />}
      {user.role === 'student' && <StudentDashboard />}
      {user.role === 'parent' && <ParentDashboard />}
    </div>
  );
}
