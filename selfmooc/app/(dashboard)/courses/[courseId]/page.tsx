'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, FileText, HelpCircle } from 'lucide-react';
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
    <div className="max-w-6xl mx-auto pb-10 space-y-6">
      <button
        type="button"
        onClick={() => router.push('/courses')}
        className="min-h-[40px] px-3.5 py-2 bg-[var(--bg-surface)] text-[var(--ink-secondary)] text-sm font-medium rounded-[var(--radius-md)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Quay lại danh sách môn</span>
      </button>

      <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] flex gap-4 items-center">
        <div className="w-12 h-12 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-md)] flex items-center justify-center shrink-0">
          <BookOpen className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h1 className="text-[20px] sm:text-[24px] font-semibold text-[var(--ink-primary)]">
            Cấu hình môn học
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-0.5">
            Quản lý tài liệu và ngân hàng câu hỏi cho môn học này.
          </p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--border-subtle)] pb-3 overflow-x-auto custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-[var(--radius-md)] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
            activeTab === 'documents'
              ? 'bg-[var(--brand-primary)] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
          }`}
        >
          <FileText className="w-4 h-4" strokeWidth={1.75} />
          <span>Kho tài liệu</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-[var(--radius-md)] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
            activeTab === 'questions'
              ? 'bg-[var(--brand-primary)] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
          }`}
        >
          <HelpCircle className="w-4 h-4" strokeWidth={1.75} />
          <span>Ngân hàng câu hỏi</span>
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
