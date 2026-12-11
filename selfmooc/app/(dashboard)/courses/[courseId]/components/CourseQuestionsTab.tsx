'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Search } from 'lucide-react';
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
            <div className="text-center py-10 font-bold text-gray-400">
              Đang lấy dữ liệu ngân hàng...
            </div>
          ) : questions.length === 0 ? (
            <div className="bg-purple-50 rounded-3xl p-10 text-center border-2 border-dashed border-purple-200">
              <span className="text-5xl mb-2 block">🤷</span>
              <p className="font-bold text-purple-500">Ngân hàng câu hỏi đang trống.</p>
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
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-white border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              {filteredQuestions.map((q, idx) => (
                <div
                  key={q.question_id}
                  className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-gray-100 hover:border-purple-300 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <p className="font-bold text-gray-500 text-sm">Câu {idx + 1}:</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs font-bold rounded-lg border">
                        Độ khó: {q.difficulty}
                      </span>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-lg">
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
                        className="w-9 h-9 bg-red-50 text-red-500 rounded-full flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-xs"
                      >
                        🗑️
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
                        className="max-h-64 w-auto rounded-xl border-2 border-purple-100 object-contain bg-gray-50 shadow-xs"
                      />
                    </div>
                  )}

                  <h4 className="font-bold text-gray-800 text-base sm:text-lg whitespace-pre-wrap leading-relaxed">
                    {q.content?.text || 'Lỗi nội dung'}
                  </h4>

                  {q.question_type === 'multiple_choice' && q.content?.options && (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.content.options.map((opt, i) => (
                        <div
                          key={i}
                          className={`p-2.5 rounded-lg text-sm border-2 ${
                            opt.is_correct
                              ? 'bg-green-50 border-green-200 font-bold text-green-700'
                              : 'bg-gray-50 border-transparent text-gray-600'
                          }`}
                        >
                          {opt.label}. {opt.text} {opt.is_correct && '✅'}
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
