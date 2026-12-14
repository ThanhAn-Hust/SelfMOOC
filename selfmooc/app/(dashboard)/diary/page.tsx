'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Clock, FileText } from 'lucide-react';
import { getMySubmissionsAction } from '@/modules/assignments/controller/submission.action';
import type { SubmissionDTO } from '@/lib/types';

export default function StudentDiaryPage() {
  const [submissions, setSubmissions] = useState<SubmissionDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      const res = await getMySubmissionsAction();
      if (!cancelled) {
        if (res.success) setSubmissions(res.data as SubmissionDTO[]);
        setIsLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const formatDate = (dateStr: string) => {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(dateStr));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Nhật ký học tập
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Theo dõi lịch sử làm bài và kết quả đánh giá của bạn.
        </p>
      </div>

      {isLoading ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-10 text-center text-sm text-[var(--ink-muted)]">
          Đang tải dữ liệu...
        </div>
      ) : submissions.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] p-12 text-center">
          <FileText className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
          <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">
            Chưa có bài nộp nào
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Lịch sử bài tập và bài kiểm tra đã nộp sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.submission_id}
                className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[var(--ink-primary)] text-sm">{sub.title}</p>
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2 py-0.5 rounded-[var(--radius-sm)] shrink-0">
                    {sub.assignment_type}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-muted)] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{formatDate(sub.submitted_at)}</span>
                </p>
                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-subtle)]">
                  {sub.status === 'graded' ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--status-success)] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" /> Đã chấm
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[var(--status-warning)] bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-warning)]" /> Chờ chấm
                    </span>
                  )}
                  <span className="font-semibold text-base text-[var(--brand-primary)] tabular-nums">
                    {sub.status === 'graded' ? `${Number(sub.grade).toFixed(2)}/10` : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-[var(--bg-subtle)]/70 text-[var(--ink-secondary)] border-b border-[var(--border-subtle)]">
                  <th className="p-4 font-medium w-16 text-center uppercase tracking-wider text-xs">
                    STT
                  </th>
                  <th className="p-4 font-medium uppercase tracking-wider text-xs">Tên bài tập</th>
                  <th className="p-4 font-medium uppercase tracking-wider text-xs">Thời gian nộp</th>
                  <th className="p-4 font-medium text-center uppercase tracking-wider text-xs">
                    Trạng thái
                  </th>
                  <th className="p-4 font-medium text-center uppercase tracking-wider text-xs">
                    Kết quả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {submissions.map((sub, idx) => (
                  <tr key={sub.submission_id} className="hover:bg-[var(--bg-canvas)]/70 transition-colors">
                    <td className="p-4 text-center text-sm text-[var(--ink-muted)] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-[var(--ink-primary)] text-sm mb-1 inline-flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" strokeWidth={1.75} />
                        <span>{sub.title}</span>
                      </p>
                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2 py-0.5 rounded-[var(--radius-sm)]">
                          {sub.assignment_type}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-[var(--ink-muted)] tabular-nums">
                      {formatDate(sub.submitted_at)}
                    </td>
                    <td className="p-4 text-center">
                      {sub.status === 'graded' ? (
                        <span className="inline-flex items-center gap-1.5 text-[var(--status-success)] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" /> Đã chấm
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[var(--status-warning)] bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-warning)]" /> Chờ chấm
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-center font-semibold text-base text-[var(--brand-primary)] tabular-nums">
                      {sub.status === 'graded' ? (
                        `${Number(sub.grade).toFixed(2)}/10`
                      ) : (
                        <span className="text-[var(--ink-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
