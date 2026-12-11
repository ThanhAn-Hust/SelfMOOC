'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAnnouncementsAction } from '@/modules/announcements/controller/announcement.action';
import { getClassAssignmentsAction } from '@/modules/assignments/controller/assignment.action';
import { getClassMaterialsAction } from '@/modules/classes/controller/class.action';
import ClassScheduleBadge from '@/app/components/ClassScheduleBadge';
import type { AnnouncementDTO, AssignmentDTO, DocumentDTO } from '@/lib/types';

export default function StudentClassDetailPage({ classId }: { classId: number }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'announcements' | 'assignments' | 'materials'>(
    'announcements'
  );

  const [announcements, setAnnouncements] = useState<AnnouncementDTO[]>([]);
  const [assignments, setAssignments] = useState<AssignmentDTO[]>([]);
  const [materials, setMaterials] = useState<DocumentDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setIsLoading(true);
      if (activeTab === 'announcements') {
        const res = await getAnnouncementsAction(classId);
        if (!cancelled && res.success) setAnnouncements(res.data as AnnouncementDTO[]);
      } else if (activeTab === 'assignments') {
        const res = await getClassAssignmentsAction(classId);
        if (!cancelled && res.success) setAssignments(res.data as AssignmentDTO[]);
      } else if (activeTab === 'materials') {
        const res = await getClassMaterialsAction(classId);
        if (!cancelled && res.success) setMaterials(res.data as DocumentDTO[]);
      }
      if (!cancelled) setIsLoading(false);
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [activeTab, classId]);

  const formatDate = (dateStr?: string | null) =>
    dateStr
      ? new Intl.DateTimeFormat('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(new Date(dateStr))
      : '';

  return (
    <div className="max-w-6xl mx-auto pb-10">
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-4 sm:mb-6 min-h-[40px] font-bold text-gray-500 hover:text-sky-500 flex items-center gap-2 transition-colors"
      >
        <span>⬅</span> Quay lại
      </button>

      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-3xl sm:rounded-[3rem] shadow-xl p-5 sm:p-8 mb-6 sm:mb-8 text-white flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
        <div className="w-16 h-16 sm:w-24 sm:h-24 bg-white/20 rounded-full flex items-center justify-center text-3xl sm:text-5xl shadow-inner backdrop-blur-xs shrink-0">
          🏫
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-4xl font-black mb-1 sm:mb-2">Không Gian Lớp Học</h1>
          <p className="text-sm sm:text-base font-medium text-blue-100 mb-2">
            Cùng xem hôm nay Thầy/Cô có dặn dò gì không nhé!
          </p>
          <div className="bg-white/10 px-2 py-1 rounded-xl border border-white/20 w-fit max-w-full">
            <ClassScheduleBadge classId={classId} />
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-6 sm:mb-8 bg-white p-2 rounded-2xl sm:rounded-3xl shadow-xs border-2 border-gray-100 overflow-x-auto max-w-full custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className={`min-h-[42px] px-4 sm:px-6 py-2.5 font-bold rounded-xl sm:rounded-2xl transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'announcements'
              ? 'bg-sky-100 text-sky-600'
              : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          📢 Thông báo
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('assignments')}
          className={`min-h-[42px] px-4 sm:px-6 py-2.5 font-bold rounded-xl sm:rounded-2xl transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'assignments'
              ? 'bg-amber-100 text-amber-600'
              : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          📝 Bài tập
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`min-h-[42px] px-4 sm:px-6 py-2.5 font-bold rounded-xl sm:rounded-2xl transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'materials'
              ? 'bg-emerald-100 text-emerald-600'
              : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          📚 Học liệu
        </button>
      </div>

      {activeTab === 'announcements' && (
        <div className="space-y-4 sm:space-y-6">
          {isLoading ? (
            <div className="text-center font-bold text-gray-400 animate-pulse py-10">
              Đang tải thông báo...
            </div>
          ) : announcements.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border-4 border-dashed border-gray-200">
              <span className="text-5xl block mb-4">📭</span>
              <p className="font-bold text-gray-500">Chưa có thông báo nào từ Thầy/Cô.</p>
            </div>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann._id}
                className="bg-white rounded-3xl p-5 sm:p-8 border-4 border-sky-50 shadow-xs relative overflow-hidden"
              >
                {ann.is_pinned && (
                  <div className="absolute top-0 right-0 bg-amber-100 text-amber-600 font-bold px-3 py-1 rounded-bl-2xl text-xs">
                    ⭐ QUAN TRỌNG
                  </div>
                )}
                <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2 pr-24">
                  {ann.title}
                </h3>
                <p className="text-xs sm:text-sm font-bold text-gray-400 mb-4">
                  🕒 {formatDate(ann.created_at)}
                </p>
                <div className="text-gray-600 bg-gray-50 p-4 sm:p-5 rounded-2xl whitespace-pre-wrap font-medium text-sm sm:text-base">
                  {ann.body}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'assignments' && (
        <div>
          {isLoading ? (
            <div className="text-center font-bold text-gray-400 animate-pulse py-10">
              Đang tìm bài tập...
            </div>
          ) : assignments.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border-4 border-dashed border-gray-200">
              <span className="text-5xl block mb-4">🎉</span>
              <p className="font-bold text-gray-500">Tuyệt vời! Hiện tại không có bài tập nào.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {assignments.map((ass) => {
                const isExhausted = Boolean(
                  ass.max_attempts && Number(ass.student_attempts) >= ass.max_attempts
                );

                return (
                  <div
                    key={ass.assignment_id}
                    className={`bg-white rounded-3xl p-5 sm:p-6 border-4 shadow-xs transition-colors ${
                      isExhausted
                        ? 'border-gray-200 opacity-80'
                        : 'border-amber-50 hover:border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <div
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0 ${
                          isExhausted
                            ? 'bg-gray-100 text-gray-400'
                            : 'bg-amber-100 text-amber-500'
                        }`}
                      >
                        📝
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-800 text-lg sm:text-xl truncate">
                          {ass.title}
                        </h3>
                        <p
                          className={`text-xs font-bold uppercase ${
                            isExhausted ? 'text-gray-400' : 'text-amber-500'
                          }`}
                        >
                          {ass.assignment_type}
                        </p>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-2xl text-sm font-bold text-gray-500 space-y-2 mb-5">
                      <p>
                        ⏳ Thời gian:{' '}
                        {ass.time_limit_min ? (
                          <span className="text-blue-500">{ass.time_limit_min} phút</span>
                        ) : (
                          'Không giới hạn'
                        )}
                      </p>
                      <p>
                        📅 Hạn chót:{' '}
                        {ass.due_date ? (
                          <span className="text-rose-500">
                            {new Date(ass.due_date).toLocaleDateString('vi-VN')}
                          </span>
                        ) : (
                          'Không có'
                        )}
                      </p>
                      <p>
                        🔄 Lượt làm:{' '}
                        <span className={isExhausted ? 'text-rose-500' : 'text-sky-500'}>
                          {ass.student_attempts || 0} / {ass.max_attempts || 'Vô hạn'}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        !isExhausted && router.push(`/assignments/${ass.assignment_id}`)
                      }
                      disabled={isExhausted}
                      className={`w-full min-h-[44px] py-3 font-black rounded-xl transition-all ${
                        isExhausted
                          ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 to-orange-500 text-white hover:shadow-lg active:scale-95'
                      }`}
                    >
                      {isExhausted ? 'ĐÃ HẾT LƯỢT LÀM BÀI' : 'LÀM BÀI NGAY'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'materials' && (
        <div>
          {isLoading ? (
            <div className="text-center font-bold text-gray-400 animate-pulse py-10">
              Đang lục tìm sách vở...
            </div>
          ) : materials.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border-4 border-dashed border-gray-200">
              <span className="text-5xl block mb-4">📂</span>
              <p className="font-bold text-gray-500">Chưa có tài liệu nào được đăng.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {materials.map((doc) => (
                <div
                  key={doc.document_id}
                  className="bg-white rounded-3xl p-4 sm:p-6 border-4 border-emerald-50 shadow-xs hover:border-emerald-200 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 bg-emerald-100 text-emerald-500 rounded-2xl flex items-center justify-center text-xl sm:text-2xl font-black uppercase shrink-0">
                      {doc.doc_type === 'video' ? '🎥' : doc.file_ext || '📄'}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-gray-800 text-base sm:text-lg truncate">
                        {doc.title}
                      </h4>
                      <p className="text-xs font-bold text-gray-400 mt-1">
                        Đăng ngày {formatDate(doc.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {doc.storage_url && doc.storage_url !== '#' && (
                      <>
                        <a
                          href={doc.storage_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Xem ${doc.title}`}
                          className="w-10 h-10 bg-sky-50 text-sky-500 rounded-full flex items-center justify-center hover:bg-sky-500 hover:text-white transition-colors"
                        >
                          👁️
                        </a>
                        <a
                          href={`${doc.storage_url}?download=1`}
                          aria-label={`Tải ${doc.title}`}
                          className="w-10 h-10 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-colors"
                        >
                          ⬇️
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
