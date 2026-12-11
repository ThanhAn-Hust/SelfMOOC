'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getCourseDocsAction } from '@/modules/courses/controller/document.action';
import { getCourseQuestionsAction } from '@/modules/courses/controller/question.action';
import type { DocumentDTO, QuestionDTO } from '@/lib/types';
import { CourseDocumentsTab } from './components/CourseDocumentsTab';
import { CourseQuestionsTab } from './components/CourseQuestionsTab';

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = Number(params.courseId);

  const [activeTab, setActiveTab] = useState<'documents' | 'questions'>('documents');
  const [isLoading, setIsLoading] = useState(true);
  const [documents, setDocuments] = useState<DocumentDTO[]>([]);
  const [questions, setQuestions] = useState<QuestionDTO[]>([]);

  const loadAllData = useCallback(async () => {
    setIsLoading(true);
    const [docsRes, questsRes] = await Promise.all([
      getCourseDocsAction(courseId),
      getCourseQuestionsAction(courseId),
    ]);
    if (docsRes.success) setDocuments(docsRes.data as DocumentDTO[]);
    if (questsRes.success) setQuestions(questsRes.data as QuestionDTO[]);
    setIsLoading(false);
  }, [courseId]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCourseDocsAction(courseId), getCourseQuestionsAction(courseId)]).then(
      ([docsRes, questsRes]) => {
        if (cancelled) return;
        if (docsRes.success) setDocuments(docsRes.data as DocumentDTO[]);
        if (questsRes.success) setQuestions(questsRes.data as QuestionDTO[]);
        setIsLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  return (
    <div className="max-w-6xl mx-auto pb-10">
      <button
        type="button"
        onClick={() => router.push('/courses')}
        className="mb-4 sm:mb-6 min-h-[40px] font-bold text-gray-500 hover:text-blue-600 flex items-center gap-2 transition-colors"
      >
        <span>⬅</span> Quay lại danh sách môn
      </button>

      <div className="bg-white rounded-3xl shadow-xs p-5 sm:p-8 mb-6 sm:mb-8 border-2 border-sky-100 flex gap-4 sm:gap-6 items-center">
        <div className="w-14 h-14 sm:w-20 sm:h-20 bg-blue-100 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl shadow-inner shrink-0">
          📘
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800">Cấu hình Môn học</h1>
          <p className="text-sm sm:text-base text-gray-500 font-medium">
            Quản lý Tài liệu và Ngân hàng câu hỏi cho môn học này
          </p>
        </div>
      </div>

      <div className="flex gap-3 mb-6 sm:mb-8 border-b-2 border-gray-100 pb-3 overflow-x-auto custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`min-h-[44px] px-5 py-2.5 font-bold rounded-2xl transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'documents'
              ? 'bg-blue-500 text-white shadow-[0_3px_0_rgb(37,99,235)]'
              : 'bg-gray-50 text-gray-600 hover:bg-blue-50'
          }`}
        >
          📄 Kho Tài Liệu
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`min-h-[44px] px-5 py-2.5 font-bold rounded-2xl transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'questions'
              ? 'bg-purple-500 text-white shadow-[0_3px_0_rgb(147,51,234)]'
              : 'bg-gray-50 text-gray-600 hover:bg-purple-50'
          }`}
        >
          ❓ Ngân Hàng Câu Hỏi
        </button>
      </div>

      {activeTab === 'documents' && (
        <CourseDocumentsTab
          courseId={courseId}
          documents={documents}
          isLoading={isLoading}
          onReload={loadAllData}
          onRemoved={(docId) =>
            setDocuments((prev) => prev.filter((d) => d.document_id !== docId))
          }
        />
      )}

      {activeTab === 'questions' && (
        <CourseQuestionsTab
          courseId={courseId}
          questions={questions}
          isLoading={isLoading}
          onReload={loadAllData}
          onRemoved={(qId) =>
            setQuestions((prev) => prev.filter((q) => q.question_id !== qId))
          }
        />
      )}
    </div>
  );
}
