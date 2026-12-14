'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import { getSubmissionDetailAction, saveGradeAction } from '@/modules/assignments/controller/grading.action';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { SubmissionAnswerDTO, SubmissionDTO } from '@/lib/types';

interface SubmissionDetailData {
  submission: SubmissionDTO;
  answers: SubmissionAnswerDTO[];
}

export default function GradingDetailPage({ params }: { params: Promise<{ submissionId: string }> }) {
  const resolvedParams = use(params);
  const submissionId = parseInt(resolvedParams.submissionId, 10);
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<SubmissionDetailData | null>(null);
  const [manualGrades, setManualGrades] = useState<Record<number, { points: number; comment: string }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      const res = await getSubmissionDetailAction(submissionId);
      if (!cancelled && res.success && res.data) {
        setData(res.data as SubmissionDetailData);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  const handleGradeChange = (qId: number, field: 'points' | 'comment', value: number | string) => {
    setManualGrades((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], [field]: value },
    }));
  };

  const handleSaveGrade = async () => {
    setIsSubmitting(true);
    const res = await saveGradeAction(submissionId, manualGrades);
    toast(res.message || (res.success ? 'Chấm bài thành công' : 'Lỗi chấm bài'), res.success ? 'success' : 'error');
    if (res.success) {
      router.push('/grading');
    }
    setIsSubmitting(false);
  };

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-[var(--ink-muted)]">
        Đang tải bài làm...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-10 space-y-6">
      <button
        type="button"
        onClick={() => router.push('/grading')}
        className="min-h-[40px] px-3.5 py-2 bg-[var(--bg-surface)] text-[var(--ink-secondary)] text-sm font-medium rounded-[var(--radius-md)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Quay lại danh sách</span>
      </button>

      <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-6 border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <p className="text-[var(--brand-primary)] font-medium text-xs tracking-wider uppercase mb-1">
            Chấm bài tự luận
          </p>
          <h1 className="text-xl font-semibold text-[var(--ink-primary)]">
            {data.submission.assignment_title}
          </h1>
        </div>
        <div className="sm:text-right">
          <p className="text-[var(--ink-muted)] text-xs">Học sinh</p>
          <p className="text-base font-semibold text-[var(--ink-primary)]">
            {data.submission.student_name}
          </p>
          <p className="text-xs font-mono text-[var(--ink-muted)]">
            {data.submission.student_code}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {data.answers.map((ans: SubmissionAnswerDTO, idx: number) => (
          <div
            key={idx}
            className={`bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 border ${
              ans.question_type === 'essay'
                ? 'border-[var(--brand-primary)]/40'
                : 'border-[var(--border-subtle)] opacity-85'
            }`}
          >
            <div className="flex justify-between items-center mb-3">
              <span className="font-semibold text-[var(--ink-primary)] text-sm">
                Câu {idx + 1}{' '}
                <span className="text-[var(--ink-muted)] font-normal">({ans.question_type})</span>
              </span>
              {ans.question_type !== 'essay' && (
                <span
                  className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium border ${
                    ans.is_correct
                      ? 'bg-emerald-50 text-[var(--status-success)] border-emerald-200'
                      : 'bg-rose-50 text-[var(--status-danger)] border-rose-200'
                  }`}
                >
                  Tự động chấm: {ans.points_earned}/{ans.points_max} đ
                </span>
              )}
            </div>

            <div className="bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] whitespace-pre-wrap mb-4">
              {ans.text_answer ||
                ans.bool_answer?.toString() ||
                `Đáp án số: ${ans.selected_index}` ||
                'Không có câu trả lời'}
            </div>

            {ans.question_type === 'essay' && (
              <div className="bg-[var(--bg-subtle)]/60 border border-[var(--border-subtle)] rounded-[var(--radius-md)] p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-[var(--ink-secondary)] font-medium text-sm">
                    Điểm số (Tối đa: {ans.points_max} đ):
                  </label>
                  <input
                    type="number"
                    max={ans.points_max}
                    min="0"
                    step="0.5"
                    className="w-24 min-h-[40px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--brand-primary)] rounded-[var(--radius-sm)] px-3 py-1.5 text-[var(--ink-primary)] font-semibold text-center outline-none tabular-nums"
                    placeholder="0"
                    onChange={(e) =>
                      handleGradeChange(ans.pg_question_id, 'points', Number(e.target.value))
                    }
                  />
                </div>
                <div>
                  <label className="text-[var(--ink-secondary)] font-medium text-sm block mb-1.5">
                    Nhận xét của giáo viên:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Nhập nhận xét cho học sinh..."
                    className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--brand-primary)] rounded-[var(--radius-md)] p-3 text-sm text-[var(--ink-primary)] outline-none resize-none placeholder:text-[var(--ink-muted)]"
                    onChange={(e) =>
                      handleGradeChange(ans.pg_question_id, 'comment', e.target.value)
                    }
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleSaveGrade}
        disabled={isSubmitting}
        className="w-full min-h-[44px] px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        <Check className="w-4 h-4" strokeWidth={1.75} />
        <span>{isSubmitting ? 'Đang lưu...' : 'Lưu điểm và gửi thông báo'}</span>
      </button>
    </div>
  );
}