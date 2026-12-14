'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getPendingSubmissionsAction } from '@/modules/assignments/controller/submission.action';
import type { SubmissionDTO } from '@/lib/types';

export default function TeacherGradingPage() {
  const [pendingSubmissions, setPendingSubmissions] = useState<SubmissionDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const res = await getPendingSubmissionsAction();
      if (res.success) setPendingSubmissions(res.data);
      setIsLoading(false);
    }
    loadData();
  }, []);

  const formatRelativeTime = (dateStr: string) => {
    const diffMs = new Date().getTime() - new Date(dateStr).getTime();
    const diffMins = Math.round(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} phút trước`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs} giờ trước`;
    return new Intl.DateTimeFormat('vi-VN').format(new Date(dateStr));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Trung tâm chấm bài
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Danh sách các bài thi tự luận đang chờ giáo viên đánh giá.
        </p>
      </div>

      {isLoading ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-12 text-center text-sm text-[var(--ink-muted)]">
          Đang tải danh sách chờ chấm...
        </div>
      ) : pendingSubmissions.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
          <CheckCircle2 className="w-8 h-8 mx-auto mb-3 text-[var(--status-success)]" strokeWidth={1.75} />
          <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">
            Không còn bài nào tồn đọng
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Bạn đã chấm xong toàn bộ bài tập tự luận của học sinh.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pendingSubmissions.map((sub) => (
            <div
              key={sub.submission_id}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-amber-50 text-[var(--status-warning)] border border-amber-200 text-[11px] font-medium uppercase tracking-wider">
                    Chờ chấm điểm
                  </span>
                </div>
                <h3 className="font-semibold text-[var(--ink-primary)] text-base line-clamp-2">
                  {sub.assignment_title}
                </h3>
              </div>

              <div className="bg-[var(--bg-canvas)] p-3.5 rounded-[var(--radius-md)] flex items-center gap-3 border border-[var(--border-subtle)]">
                <div className="w-9 h-9 bg-[var(--brand-tint)] rounded-full flex items-center justify-center text-[var(--brand-primary)] font-semibold text-sm shrink-0">
                  {(sub.student_name || 'H').charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm text-[var(--ink-primary)] truncate">
                    {sub.student_name}
                  </p>
                  <p className="text-xs font-mono text-[var(--ink-muted)] truncate">
                    {sub.student_code} • {formatRelativeTime(sub.submitted_at)}
                  </p>
                </div>
              </div>

              <Link
                href={`/grading/${sub.submission_id}`}
                className="w-full min-h-[44px] px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Mở bài chấm</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}