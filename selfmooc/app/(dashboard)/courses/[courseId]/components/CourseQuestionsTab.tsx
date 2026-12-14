'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Check, HelpCircle, Search, Trash2 } from 'lucide-react';
import { matchesVietnamese } from '@/lib/search';
import { deleteQuestionAction } from '@/modules/courses/controller/question.action';
import { ConfirmDialog } from '@/app/components/ui/ConfirmDialog';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { QuestionDTO } from '@/lib/types';
import { QuestionForm } from './QuestionForm';

export function CourseQuestionsTab({
  courseId,
  questions,
  isLoading,
  onReload,
  onRemoved,
}: {
  courseId: number;
  questions: QuestionDTO[];
  isLoading: boolean;
  onReload: () => Promise<void>;
  onRemoved: (questionId: number) => void;
}) {
  const { toast } = useToast();
  const [confirmQId, setConfirmQId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredQuestions = questions.filter((q) =>
    matchesVietnamese(q.content?.text, searchQuery)
  );

  const handleConfirmDelete = async () => {
    if (confirmQId === null) return;
    setIsDeleting(true);
    const res = await deleteQuestionAction(confirmQId, courseId);
    toast(
      res.message || (res.success ? 'Đã xóa câu hỏi' : 'Lỗi xóa câu hỏi'),
      res.success ? 'success' : 'error'
    );
    if (res.success) {
      onRemoved(confirmQId);
    }
    setIsDeleting(false);
    setConfirmQId(null);
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-1">
          <QuestionForm courseId={courseId} onCreated={onReload} />
        </div>

        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="text-center py-10 text-sm text-[var(--ink-muted)]">
              Đang tải dữ liệu ngân hàng câu hỏi...
            </div>
          ) : questions.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-10 text-center border border-dashed border-[var(--border-strong)]">
              <HelpCircle className="w-8 h-8 mx-auto mb-2 text-[var(--ink-muted)]" strokeWidth={1.75} />
              <p className="text-sm font-medium text-[var(--ink-muted)]">Ngân hàng câu hỏi đang trống.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm câu hỏi (không cần dấu)..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              {filteredQuestions.map((q, idx) => (
                <div
                  key={q.question_id}
                  className="bg-[var(--bg-surface)] p-4 sm:p-5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <p className="font-medium text-[var(--ink-muted)] text-sm">Câu {idx + 1}:</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-1 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-subtle)]">
                        Độ khó: {q.difficulty}
                      </span>
                      <span className="px-2 py-1 bg-[var(--brand-tint)] text-[var(--brand-primary)] text-xs font-medium rounded-[var(--radius-sm)]">
                        {q.question_type === 'multiple_choice'
                          ? 'Trắc nghiệm'
                          : q.question_type === 'true_false'
                            ? 'Đúng/Sai'
                            : 'Tự luận'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmQId(q.question_id)}
                        aria-label={`Xóa câu hỏi ${idx + 1}`}
                        className="w-8 h-8 bg-rose-50 text-[var(--status-danger)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--status-danger)] hover:text-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {q.content?.media && q.content.media.length > 0 && (
                    <div className="mb-3">
                      <Image
                        src={q.content.media[0].url}
                        alt="Minh họa câu hỏi"
                        width={400}
                        height={256}
                        unoptimized
                        className="max-h-64 w-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] object-contain bg-[var(--bg-canvas)]"
                      />
                    </div>
                  )}

                  <h4 className="font-medium text-[var(--ink-primary)] text-sm sm:text-base whitespace-pre-wrap leading-relaxed">
                    {q.content?.text || 'Lỗi nội dung'}
                  </h4>

                  {q.question_type === 'multiple_choice' && q.content?.options && (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.content.options.map((opt, i) => (
                        <div
                          key={i}
                          className={`p-2.5 rounded-[var(--radius-sm)] text-sm border flex items-center justify-between gap-2 ${
                            opt.is_correct
                              ? 'bg-emerald-50 border-emerald-200 font-medium text-[var(--status-success)]'
                              : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          <span>
                            {opt.label}. {opt.text}
                          </span>
                          {opt.is_correct && <Check className="w-4 h-4 shrink-0" strokeWidth={2} />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmQId !== null}
        title="Xóa câu hỏi"
        description="Xóa câu hỏi này khỏi ngân hàng câu hỏi? Hành động này không thể hoàn tác."
        confirmLabel="Xóa câu hỏi"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmQId(null)}
      />
    </>
  );
}
