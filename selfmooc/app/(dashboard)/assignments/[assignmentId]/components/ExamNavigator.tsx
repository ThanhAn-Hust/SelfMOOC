'use client';

import { Maximize2, Send, ShieldAlert } from 'lucide-react';
import type { QuestionDTO } from '@/lib/types';
import type { ExamAnswerValue } from './ExamQuestionCard';

export function ExamNavigator({
  questions,
  answers,
  timeLeft,
  isHomework,
  isFullscreen,
  isSubmitting,
  onRequestFullscreen,
  onOpenSubmit,
  formatTime,
}: {
  questions: QuestionDTO[];
  answers: Record<number, ExamAnswerValue>;
  timeLeft: number | null;
  isHomework: boolean;
  isFullscreen: boolean;
  isSubmitting: boolean;
  onRequestFullscreen: () => void;
  onOpenSubmit: () => void;
  formatTime: (sec: number) => string;
}) {
  return (
    <div className="space-y-4">
      {!isHomework && (
        <div className="bg-[var(--brand-accent-tint)] border border-[var(--brand-accent)]/30 rounded-[var(--radius-lg)] p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className="w-4 h-4 text-[var(--brand-accent)] shrink-0 mt-0.5"
              strokeWidth={1.75}
            />
            <div>
              <p className="text-xs font-semibold text-[var(--brand-accent)]">
                Chế độ thi nghiêm ngặt
              </p>
              <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                Khóa F12, chuột phải, sao chép. Vi phạm 3 lần sẽ hủy bài thi.
              </p>
            </div>
          </div>

          {!isFullscreen && (
            <button
              type="button"
              onClick={onRequestFullscreen}
              className="w-full min-h-[38px] py-2 px-3 bg-[var(--brand-accent)] hover:opacity-90 text-white text-xs font-semibold rounded-[var(--radius-sm)] transition-opacity duration-150 ease-out flex items-center justify-center gap-1.5"
            >
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Bật toàn màn hình</span>
            </button>
          )}
        </div>
      )}

      {timeLeft !== null && (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-4 border border-[var(--border-subtle)] text-center">
          <p className="text-xs font-medium text-[var(--ink-muted)] mb-1">Thời gian còn lại</p>
          <p
            className={`text-3xl font-semibold font-mono tabular-nums ${
              timeLeft < 300 ? 'text-[var(--status-danger)]' : 'text-[var(--brand-primary)]'
            }`}
          >
            {formatTime(timeLeft)}
          </p>
        </div>
      )}

      <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-4 border border-[var(--border-subtle)]">
        <p className="text-xs font-medium text-[var(--ink-muted)] mb-3 pb-2.5 border-b border-[var(--border-subtle)]">
          Danh sách câu hỏi
        </p>
        <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 gap-2 mb-5">
          {questions.map((q, idx) => {
            const answered = answers[q.question_id] !== undefined && answers[q.question_id] !== '';
            return (
              <button
                type="button"
                key={q.question_id}
                onClick={() =>
                  document
                    .getElementById(`question-${q.question_id}`)
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
                className={`aspect-square min-h-[38px] rounded-[var(--radius-sm)] font-mono tabular-nums font-medium text-sm flex items-center justify-center border transition-colors duration-150 ease-out ${
                  answered
                    ? 'bg-[var(--brand-primary)] border-[var(--brand-primary)] text-white'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenSubmit}
          disabled={isSubmitting}
          className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-semibold rounded-[var(--radius-md)] transition-colors duration-150 ease-out disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" strokeWidth={1.75} />
          <span>{isSubmitting ? 'Đang nộp bài...' : 'Nộp bài thi'}</span>
        </button>
      </div>
    </div>
  );
}
