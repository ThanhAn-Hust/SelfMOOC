'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap } from 'lucide-react';
import { getMyLearningAction } from '@/modules/courses/controller/course.action';
import ClassScheduleBadge from '@/app/components/ClassScheduleBadge';

interface StudentClassItem {
  class_id: number;
  class_name: string;
  course_name: string;
  academic_year: string;
  thumbnail_url?: string | null;
  enrollment_status: string;
  overall_grade?: number | string | null;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Đang học',
  COMPLETED: 'Hoàn thành',
  DROPPED: 'Đã dừng',
};

export default function StudentClassesPage() {
  const [classes, setClasses] = useState<StudentClassItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMyLearningAction().then((res) => {
      if (cancelled) return;
      if (res.success) setClasses(res.data);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-12 text-center text-sm text-[var(--ink-muted)]">
          Đang tải danh sách lớp học...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Lớp học của bạn
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Danh sách lớp đang theo học, lịch học và điểm tổng kết.
        </p>
      </div>

      {classes.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
          <GraduationCap className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
          <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">
            Bạn chưa tham gia lớp nào
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Hãy đợi giáo viên thêm bạn vào lớp học để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => {
            const statusKey = cls.enrollment_status?.toUpperCase() || '';
            const statusLabel = STATUS_LABELS[statusKey] || cls.enrollment_status;

            return (
              <div
                key={cls.class_id}
                className="group bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--brand-primary)] min-w-0">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{cls.course_name}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] text-xs font-mono shrink-0">
                      {cls.academic_year}
                    </span>
                  </div>

                  <h2 className="text-[19px] font-semibold text-[var(--ink-primary)] leading-snug group-hover:text-[var(--brand-primary)] transition-colors">
                    {cls.class_name}
                  </h2>

                  <ClassScheduleBadge classId={cls.class_id} />
                </div>

                <div className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--brand-tint)] text-[var(--brand-primary)] text-xs font-medium">
                      {statusLabel}
                    </span>
                    {cls.overall_grade != null && cls.overall_grade !== '' && (
                      <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--ink-primary)] text-xs font-medium tabular-nums">
                        Điểm: {cls.overall_grade}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/classes/${cls.class_id}`}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <span>Vào lớp học</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}