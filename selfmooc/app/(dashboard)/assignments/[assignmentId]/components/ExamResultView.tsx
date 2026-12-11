'use client';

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
    <div className="min-h-screen bg-gray-50 w-full flex items-center justify-center px-4 py-8">
      <div
        className={`p-6 sm:p-10 rounded-3xl sm:rounded-[3rem] border-b-8 text-center max-w-lg w-full shadow-2xl ${
          resultData.isCheated
            ? 'bg-rose-50 border-rose-200'
            : 'bg-white border-sky-100'
        }`}
      >
        {resultData.isCheated ? (
          <>
            <div className="text-6xl sm:text-8xl mb-4 sm:mb-6">🚨</div>
            <h2 className="text-2xl sm:text-3xl font-black text-rose-600 mb-3 sm:mb-4">
              VI PHẠM QUY CHẾ
            </h2>
            <p className="text-gray-600 mb-6 sm:mb-8 font-medium text-sm sm:text-base">
              Hệ thống phát hiện bạn đã vi phạm quy chế thi quá số lần quy định. Bài thi đã bị hủy
              và tự động ghi nhận 0 điểm.
            </p>
            <div className="bg-rose-100 border border-rose-200 rounded-3xl p-6 mb-6 sm:mb-8 text-rose-600">
              <p className="font-black text-5xl sm:text-6xl">
                0<span className="text-2xl sm:text-3xl opacity-50">/10</span>
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="text-6xl sm:text-8xl mb-4 sm:mb-6">🎉</div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-800 mb-6">
              Nộp bài thành công!
            </h2>
            {resultData.needsManualGrading ? (
              <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 mb-8 text-amber-700 font-medium text-sm sm:text-base">
                <span className="text-2xl block mb-2">✍️</span>
                Bài thi của bạn có câu hỏi tự luận. Vui lòng chờ Thầy/Cô chấm bài để biết kết quả
                cuối cùng nhé!
              </div>
            ) : (
              <div className="bg-gray-50 border border-gray-100 rounded-3xl p-6 sm:p-8 mb-8 shadow-inner">
                <p className="text-gray-500 font-black uppercase tracking-widest mb-4 text-xs">
                  SỐ CÂU TRẢ LỜI ĐÚNG
                </p>
                <div className="flex items-baseline justify-center font-black gap-1">
                  <span className="text-5xl sm:text-7xl text-sky-500 tracking-tight">
                    {resultData.correctCount}
                  </span>
                  <span className="text-3xl sm:text-4xl text-gray-400">
                    /{resultData.totalQuestions}
                  </span>
                </div>
              </div>
            )}
          </>
        )}
        <button
          type="button"
          onClick={onBackToClass}
          className="w-full min-h-[48px] py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 text-base sm:text-lg font-black rounded-2xl transition-all shadow-[0_4px_0_rgb(209,213,219)] active:translate-y-[2px]"
        >
          TRỞ VỀ LỚP HỌC
        </button>
      </div>
    </div>
  );
}
