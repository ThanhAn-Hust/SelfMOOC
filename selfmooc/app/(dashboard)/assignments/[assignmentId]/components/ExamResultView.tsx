'use client';

import { AlertTriangle, CheckCircle2, FileEdit } from 'lucide-react';

export interface ExamResultData {
  correctCount: number;
  totalQuestions: number;
  needsManualGrading: boolean;
  isCheated?: boolean;
}

export function ExamResultView({
  resultData,
  onBackToClass,
}: {
  resultData: ExamResultData;
  onBackToClass: () => void;
}) {
  return (
    <div className="min-h-[75vh] w-full flex items-center justify-center px-4 py-8">
      <div className="p-6 sm:p-8 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center max-w-md w-full space-y-5">
        {resultData.isCheated ? (
          <>
            <div className="w-12 h-12 rounded-[var(--radius-md)] bg-rose-50 text-[var(--status-danger)] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <h1 className="text-[22px] font-semibold text-[var(--status-danger)]">
              Vi phạm quy chế thi
            </h1>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              Hệ thống phát hiện bạn đã vi phạm quy chế thi quá số lần quy định. Bài thi đã bị hủy
              và ghi nhận 0 điểm.
            </p>
            <div className="bg-rose-50 border border-[var(--status-danger)]/20 rounded-[var(--radius-md)] p-5 text-[var(--status-danger)]">
              <p className="font-mono tabular-nums font-semibold text-4xl">0/10</p>
            </div>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <h1 className="text-[22px] font-semibold text-[var(--ink-primary)]">
              Nộp bài thành công
            </h1>
            {resultData.needsManualGrading ? (
              <div className="bg-[var(--bg-subtle)] rounded-[var(--radius-md)] p-5 text-[var(--ink-secondary)] text-sm leading-relaxed flex flex-col items-center gap-2">
                <FileEdit className="w-5 h-5 text-[var(--brand-primary)]" strokeWidth={1.75} />
                <span>
                  Bài thi có câu hỏi tự luận. Vui lòng chờ giáo viên chấm điểm để xem kết quả cuối
                  cùng.
                </span>
              </div>
            ) : (
              <div className="bg-[var(--bg-subtle)] rounded-[var(--radius-md)] p-6">
                <p className="text-xs font-medium text-[var(--ink-muted)] mb-2">
                  Số câu trả lời đúng
                </p>
                <p className="font-mono tabular-nums font-semibold text-4xl text-[var(--brand-primary)]">
                  {resultData.correctCount}/{resultData.totalQuestions}
                </p>
              </div>
            )}
          </>
        )}
        <button
          type="button"
          onClick={onBackToClass}
          className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-semibold rounded-[var(--radius-md)] transition-colors duration-150 ease-out"
        >
          Trở về lớp học
        </button>
      </div>
    </div>
  );
}
