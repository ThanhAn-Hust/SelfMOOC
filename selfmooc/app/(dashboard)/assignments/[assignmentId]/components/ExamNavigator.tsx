'use client';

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
    <div className="space-y-4 sm:space-y-6">
      {!isHomework && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-start gap-3">
            <span className="text-rose-500 text-2xl shrink-0">🛡️</span>
            <div>
              <p className="text-rose-600 font-black text-xs uppercase tracking-widest">
                CHẾ ĐỘ THI NGHIÊM NGẶT
              </p>
              <p className="text-gray-600 text-xs font-medium mt-0.5 leading-relaxed">
                Khóa F12, chuột phải, copy/paste. Vi phạm 3 lần sẽ tự động hủy bài thi 0 điểm.
              </p>
            </div>
          </div>

          {!isFullscreen && (
            <button
              type="button"
              onClick={onRequestFullscreen}
              className="w-full min-h-[40px] py-2 px-3 bg-rose-500 hover:bg-rose-600 text-white text-xs font-black rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5"
            >
              <span>⛶</span> Bật Toàn Màn Hình
            </button>
          )}
        </div>
      )}

      {timeLeft !== null && (
        <div className="bg-white rounded-3xl p-5 border-2 border-gray-100 shadow-xs">
          <div
            className={`text-center p-4 rounded-2xl border-2 transition-colors ${
              timeLeft < 300
                ? 'bg-rose-50 border-rose-200 text-rose-600 animate-pulse'
                : 'bg-sky-50 border-sky-200 text-sky-600'
            }`}
          >
            <p className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-70">
              Thời gian còn lại
            </p>
            <p className="text-3xl sm:text-4xl font-black font-mono">{formatTime(timeLeft)}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl p-5 border-2 border-gray-100 shadow-xs">
        <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4 pb-3 border-b border-gray-100 text-center">
          Tiến độ làm bài
        </p>
        <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5 gap-2 mb-6">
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
                className={`aspect-square min-h-[38px] rounded-xl font-black text-sm flex items-center justify-center border-2 transition-all ${
                  answered
                    ? 'bg-sky-500 border-sky-400 text-white shadow-xs'
                    : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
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
          className="w-full min-h-[48px] py-3.5 bg-emerald-500 text-white font-black rounded-2xl hover:bg-emerald-400 shadow-[0_3px_0_rgb(5,150,105)] active:translate-y-[2px] disabled:opacity-50"
        >
          {isSubmitting ? 'ĐANG XỬ LÝ...' : '🚀 NỘP BÀI THI'}
        </button>
      </div>
    </div>
  );
}
