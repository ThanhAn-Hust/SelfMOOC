'use client';

import Image from 'next/image';
import type { QuestionDTO } from '@/lib/types';

export type ExamAnswerValue = number | boolean | string | undefined;

export function ExamQuestionCard({
  question,
  index,
  answer,
  onSelect,
}: {
  question: QuestionDTO;
  index: number;
  answer: ExamAnswerValue;
  onSelect: (questionId: number, value: ExamAnswerValue) => void;
}) {
  return (
    <div
      id={`question-${question.question_id}`}
      className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] scroll-mt-36"
    >
      <div className="flex justify-between items-center mb-4 pb-3 border-b border-[var(--border-subtle)] gap-2">
        <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
          Câu <span className="font-mono tabular-nums">{index + 1}</span>
          <span className="text-xs text-[var(--ink-muted)] font-mono tabular-nums font-normal ml-2">
            ({question.points} điểm)
          </span>
        </h2>
        <span className="text-xs font-medium bg-[var(--bg-subtle)] text-[var(--ink-secondary)] px-2.5 py-0.5 rounded-[var(--radius-sm)] shrink-0">
          {question.question_type === 'multiple_choice'
            ? 'Trắc nghiệm'
            : question.question_type === 'true_false'
              ? 'Đúng / Sai'
              : 'Tự luận'}
        </span>
      </div>

      <div className="text-[var(--ink-primary)] text-[15px] mb-5 leading-relaxed select-none whitespace-pre-wrap">
        {question.content?.text}
      </div>

      {question.content?.media && question.content.media.length > 0 && (
        <div className="mb-5">
          <Image
            src={question.content.media[0].url}
            alt="Minh họa"
            width={480}
            height={320}
            unoptimized
            className="max-h-72 w-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] pointer-events-none select-none object-contain"
          />
        </div>
      )}

      {question.question_type === 'multiple_choice' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {question.content?.options?.map((opt, optIdx) => {
            const isSelected = answer === optIdx;
            return (
              <button
                type="button"
                key={optIdx}
                onClick={() => onSelect(question.question_id, optIdx)}
                className={`flex items-center text-left gap-3 p-3.5 min-h-[44px] rounded-[var(--radius-md)] border transition-colors duration-150 ease-out outline-none ${
                  isSelected
                    ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)]'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div
                  className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center ${
                    isSelected
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                  }`}
                >
                  {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                </div>
                <span className="text-sm font-medium">
                  {opt.label}. {opt.text}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {question.question_type === 'true_false' && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSelect(question.question_id, true)}
            className={`min-h-[44px] py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border transition-colors duration-150 ease-out ${
              answer === true
                ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            Đúng
          </button>
          <button
            type="button"
            onClick={() => onSelect(question.question_id, false)}
            className={`min-h-[44px] py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border transition-colors duration-150 ease-out ${
              answer === false
                ? 'bg-[var(--brand-accent-tint)] border-[var(--brand-accent)] text-[var(--brand-accent)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            Sai
          </button>
        </div>
      )}

      {question.question_type === 'essay' && (
        <textarea
          rows={6}
          className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] p-3.5 text-sm focus:border-[var(--brand-primary)] focus:bg-[var(--bg-surface)] transition-colors duration-150 ease-out outline-none text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          value={typeof answer === 'string' ? answer : ''}
          onChange={(e) => onSelect(question.question_id, e.target.value)}
          placeholder="Nhập bài làm của bạn..."
        />
      )}
    </div>
  );
}
