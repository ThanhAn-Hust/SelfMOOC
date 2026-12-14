'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bell, BookOpen, Calendar, CheckSquare, FileText, GraduationCap, Users } from 'lucide-react';

import ClassStudentsTab from './tabs/ClassStudentTab';
import ClassQuizzesTab from './tabs/ClassQuizzesTab';
import ClassMaterialsTab from './tabs/ClassMaterialsTab';
import ClassAttendanceTab from './tabs/ClassAttendanceTab';
import ClassScheduleTab from './tabs/ClassScheduleTab';
import ClassAnnouncementTab from './tabs/ClassAnnouncementTab';

export default function TeacherClassDetailPage ({ params }: { params: Promise<{ classId: string }> }) {
  const resolvedParams = use(params);
  const classId = parseInt(resolvedParams.classId);
  const router = useRouter();

  // Chỉ giữ lại đúng 1 State quản lý việc chuyển Tab
  const [activeTab, setActiveTab] = useState<'announcements' | 'students' | 'quizzes' | 'materials' | 'attendance' | 'schedule'>('students');

  return (
    <div className="max-w-6xl mx-auto pb-10 space-y-6">
      <button
        type="button"
        onClick={() => router.push('/classes')}
        className="min-h-[40px] px-3.5 py-2 bg-[var(--bg-surface)] text-[var(--ink-secondary)] text-sm font-medium rounded-[var(--radius-md)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Quay lại danh sách lớp</span>
      </button>

      <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] flex items-center gap-4">
        <div className="w-12 h-12 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-md)] flex items-center justify-center shrink-0">
          <GraduationCap className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-[var(--brand-primary)] font-mono text-xs uppercase tracking-wider mb-0.5">
            ID lớp: #{classId}
          </p>
          <h1 className="text-[20px] sm:text-[24px] font-semibold text-[var(--ink-primary)]">
            Quản lý lớp học
          </h1>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar border-b border-[var(--border-subtle)]">
        {[
          { key: 'announcements', label: 'Thông báo', icon: Bell },
          { key: 'students', label: 'Học sinh', icon: Users },
          { key: 'quizzes', label: 'Bài tập & Quiz', icon: FileText },
          { key: 'materials', label: 'Học liệu', icon: BookOpen },
          { key: 'attendance', label: 'Điểm danh', icon: CheckSquare },
          { key: 'schedule', label: 'Lịch học', icon: Calendar },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-[var(--radius-md)] transition-colors whitespace-nowrap inline-flex items-center gap-2 shrink-0 ${
                active
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* HIỂN THỊ NỘI DUNG DỰA VÀO TAB ĐANG CHỌN */}
      {activeTab === 'announcements' && <ClassAnnouncementTab classId={classId} />}
      {activeTab === 'students' && <ClassStudentsTab classId={classId} />}
      
      {activeTab === 'quizzes' && <ClassQuizzesTab classId={classId} />}
      {activeTab === 'materials' && <ClassMaterialsTab classId={classId} />}
      {activeTab === 'attendance' && <ClassAttendanceTab classId={classId} />}
      {activeTab === 'schedule' && <ClassScheduleTab classId={classId} />}
      
    </div>
  );
}