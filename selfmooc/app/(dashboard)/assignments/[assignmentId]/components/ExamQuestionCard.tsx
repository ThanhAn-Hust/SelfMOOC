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
      className="bg-white rounded-3xl p-5 sm:p-8 border-2 border-gray-100 shadow-xs scroll-mt-24"
    >
      <div className="flex justify-between items-center mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100 gap-2">
        <h3 className="text-base sm:text-lg font-bold text-sky-600">
          Câu {index + 1}{' '}
          <span className="text-xs text-gray-400 font-bold ml-1 sm:ml-2">
            ({question.points} điểm)
          </span>
        </h3>
        <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded-md border border-gray-200 uppercase shrink-0">
          {question.question_type.replace('_', ' ')}
        </span>
      </div>

      <div className="text-gray-800 font-bold text-base sm:text-lg mb-6 leading-relaxed select-none whitespace-pre-wrap">
        {question.content?.text}
      </div>

      {question.content?.media && question.content.media.length > 0 && (
        <div className="mb-6">
          <Image
            src={question.content.media[0].url}
            alt="Minh họa"
            width={480}
            height={320}
            unoptimized
            className="max-h-72 w-auto rounded-2xl border-2 border-gray-100 shadow-xs pointer-events-none select-none object-contain"
          />
        </div>
      )}

      {question.question_type === 'multiple_choice' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {question.content?.options?.map((opt, optIdx) => {
            const isSelected = answer === optIdx;
            return (
              <button
                type="button"
                key={optIdx}
                onClick={() => onSelect(question.question_id, optIdx)}
                className={`flex items-center text-left gap-3 sm:gap-4 p-3.5 sm:p-4 min-h-[48px] rounded-2xl border-2 transition-all outline-none ${
                  isSelected
                    ? 'bg-sky-50 border-sky-500 shadow-xs'
                    : 'bg-gray-50 border-gray-200 hover:border-sky-300'
                }`}
              >
                <div
                  className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
                    isSelected ? 'border-sky-500 bg-sky-500' : 'border-gray-300 bg-white'
                  }`}
                >
                  {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                </div>
                <span
                  className={`font-bold text-sm sm:text-base ${
                    isSelected ? 'text-sky-700' : 'text-gray-600'
                  }`}
                >
                  {opt.label}. {opt.text}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {question.question_type === 'true_false' && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onSelect(question.question_id, true)}
            className={`min-h-[48px] py-3.5 font-bold rounded-2xl border-2 transition-all ${
              answer === true
                ? 'bg-emerald-50 border-emerald-500 text-emerald-600 shadow-xs'
                : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-emerald-300'
            }`}
          >
            ĐÚNG
          </button>
          <button
            type="button"
            onClick={() => onSelect(question.question_id, false)}
            className={`min-h-[48px] py-3.5 font-bold rounded-2xl border-2 transition-all ${
              answer === false
                ? 'bg-rose-50 border-rose-500 text-rose-600 shadow-xs'
                : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-rose-300'
            }`}
          >
            SAI
          </button>
        </div>
      )}

      {question.question_type === 'essay' && (
        <textarea
          rows={6}
          className="w-full bg-gray-50 border-2 border-gray-200 rounded-2xl p-4 focus:border-sky-500 focus:bg-white transition-colors outline-none text-gray-800 font-medium placeholder:text-gray-400"
          value={typeof answer === 'string' ? answer : ''}
          onChange={(e) => onSelect(question.question_id, e.target.value)}
          placeholder="Nhập bài làm của bạn vào đây..."
        />
      )}
    </div>
  );
}
