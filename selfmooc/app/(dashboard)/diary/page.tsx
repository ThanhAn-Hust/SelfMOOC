'use client';

import { useEffect, useState } from 'react';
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
    <div className="max-w-6xl mx-auto pb-10">
      <div className="flex items-center gap-4 mb-6 sm:mb-10">
        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-sky-100 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl border-2 border-sky-200 shadow-sm shrink-0">
          📖
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800">Nhật Ký Học Tập</h1>
          <p className="text-sm sm:text-base text-gray-500 font-bold mt-1">
            Nơi lưu giữ mọi nỗ lực và điểm số của bạn
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-3xl border-2 border-sky-100 p-10 text-center text-sky-500 font-bold animate-pulse">
          ⏳ Đang tải dữ liệu...
        </div>
      ) : submissions.length === 0 ? (
        <div className="bg-white rounded-3xl border-2 border-sky-100 p-12 sm:p-20 text-center text-gray-400 font-bold">
          <span className="text-5xl sm:text-6xl block mb-4">📭</span>
          Bạn chưa có lịch sử làm bài nào.
        </div>
      ) : (
        <>
          {/* MOBILE VIEW (< md): Card List */}
          <div className="md:hidden space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.submission_id}
                className="bg-white rounded-2xl border-2 border-sky-100 p-4 shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-gray-800 text-base">{sub.title}</p>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 bg-sky-100 border border-sky-200 px-2 py-0.5 rounded-md shrink-0">
                    {sub.assignment_type}
                  </span>
                </div>
                <p className="text-xs font-semibold text-gray-500">
                  🕒 {formatDate(sub.submitted_at)}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  {sub.status === 'graded' ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" /> Đã chấm
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Chờ chấm
                    </span>
                  )}
                  <span className="font-black text-xl text-sky-500">
                    {sub.status === 'graded' ? `${Number(sub.grade).toFixed(2)}/10` : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* DESKTOP VIEW (md+): Responsive Table */}
          <div className="hidden md:block bg-white rounded-[2rem] border-2 border-sky-100 overflow-x-auto shadow-sm">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-sky-50/50 text-sky-700 text-sm border-b-2 border-sky-100">
                  <th className="p-5 font-black w-20 text-center uppercase tracking-wider text-xs">
                    STT
                  </th>
                  <th className="p-5 font-black uppercase tracking-wider text-xs">Tên bài tập</th>
                  <th className="p-5 font-black uppercase tracking-wider text-xs">Thời gian nộp</th>
                  <th className="p-5 font-black text-center uppercase tracking-wider text-xs">
                    Trạng thái
                  </th>
                  <th className="p-5 font-black text-center uppercase tracking-wider text-xs">
                    Kết quả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {submissions.map((sub, idx) => (
                  <tr key={sub.submission_id} className="hover:bg-sky-50 transition-colors group">
                    <td className="p-5 text-center font-bold text-gray-400 group-hover:text-sky-500">
                      {idx + 1}
                    </td>
                    <td className="p-5">
                      <p className="font-bold text-gray-800 text-base mb-1 group-hover:text-blue-600">
                        {sub.title}
                      </p>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 bg-sky-100 border border-sky-200 px-2.5 py-1 rounded-md">
                        {sub.assignment_type}
                      </span>
                    </td>
                    <td className="p-5 text-sm font-bold text-gray-500">
                      {formatDate(sub.submitted_at)}
                    </td>
                    <td className="p-5 text-center">
                      {sub.status === 'graded' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Đã chấm
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Chờ chấm
                        </span>
                      )}
                    </td>
                    <td className="p-5 text-center font-black text-2xl text-sky-500">
                      {sub.status === 'graded' ? (
                        `${Number(sub.grade).toFixed(2)}/10`
                      ) : (
                        <span className="text-gray-300">—</span>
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
