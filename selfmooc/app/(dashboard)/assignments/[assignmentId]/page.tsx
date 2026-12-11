'use client';

import { use, useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  getAssignmentForStudentAction,
  reportExamViolationAction,
} from '@/modules/assignments/controller/assignment.action';
import { submitAssignmentAction } from '@/modules/assignments/controller/submission.action';
import { useAntiCheat } from '@/modules/assignments/hooks/useAntiCheat';
import { ConfirmDialog } from '@/app/components/ui/ConfirmDialog';
import { Modal } from '@/app/components/ui/Modal';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { AssignmentDTO, QuestionDTO } from '@/lib/types';
import { ExamResultView, type ExamResultData } from './components/ExamResultView';
import { ExamQuestionCard, type ExamAnswerValue } from './components/ExamQuestionCard';
import { ExamNavigator } from './components/ExamNavigator';

export default function TakeAssignmentPage({
  params,
}: {
  params: Promise<{ assignmentId: string }>;
}) {
  const resolvedParams = use(params);
  const assignmentId = parseInt(resolvedParams.assignmentId, 10);
  const router = useRouter();
  const { toast } = useToast();
  const draftKey = `exam_draft_${assignmentId}`;

  const [assignment, setAssignment] = useState<AssignmentDTO | null>(null);
  const [questions, setQuestions] = useState<QuestionDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [answers, setAnswers] = useState<Record<number, ExamAnswerValue>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [resultData, setResultData] = useState<ExamResultData | null>(null);
  const [showCheatWarning, setShowCheatWarning] = useState(false);
  const [currentCheatReason, setCurrentCheatReason] = useState('');
  const [examSessionId, setExamSessionId] = useState<number | undefined>(undefined);
  const [examStarted, setExamStarted] = useState(false);

  const answersRef = useRef(answers);
  const timeLeftRef = useRef(timeLeft);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
    try {
      if (Object.keys(answers).length > 0) {
        localStorage.setItem(draftKey, JSON.stringify(answers));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [answers, draftKey]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // Ignore
    }
  }, [draftKey]);

  const handleCheatSubmit = useCallback(
    async (reason?: string) => {
      setShowCheatWarning(false);
      setShowConfirmModal(false);
      setIsSubmitting(true);

      const timeSpentSec = assignment?.time_limit_min
        ? assignment.time_limit_min * 60 - (timeLeftRef.current || 0)
        : 0;
      const res = await submitAssignmentAction(assignmentId, {}, timeSpentSec, examSessionId);

      if (res.success) {
        clearDraft();
        setResultData({
          correctCount: 0,
          totalQuestions: questions.length,
          needsManualGrading: false,
          isCheated: true,
        });
      } else {
        toast('Lỗi hệ thống khi xử lý vi phạm: ' + (reason || ''), 'error');
      }
      setIsSubmitting(false);
    },
    [assignment, assignmentId, examSessionId, questions.length, clearDraft, toast]
  );

  const isExamMode =
    Boolean(assignment) &&
    assignment?.assignment_type !== 'homework' &&
    examStarted &&
    !resultData &&
    !isSubmitting &&
    !isLoading;

  const { violationCount, lastReason, isFullscreen, requestFullscreen } = useAntiCheat({
    enabled: isExamMode,
    maxViolations: 3,
    onViolation: (_count, reason) => {
      setCurrentCheatReason(reason);
      setShowCheatWarning(true);
      if (examSessionId) {
        void reportExamViolationAction(examSessionId, reason);
      }
    },
    onDisqualify: (reason) => {
      if (examSessionId) {
        void reportExamViolationAction(examSessionId, reason);
      }
      handleCheatSubmit(reason);
    },
  });

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      const res = await getAssignmentForStudentAction(assignmentId);
      if (cancelled) return;
      if (res.success && res.data) {
        const loadedAss = res.data.assignment as AssignmentDTO;
        setAssignment(loadedAss);
        setQuestions(res.data.questions as unknown as QuestionDTO[]);
        if (loadedAss.assignment_type === 'homework') {
          setExamStarted(true);
        }
        const sessionInfo = (res.data as { examSession?: { session_id: number; remaining_sec: number | null } | null }).examSession;
        if (sessionInfo?.session_id) {
          setExamSessionId(sessionInfo.session_id);
        }
        if (sessionInfo?.remaining_sec !== null && sessionInfo?.remaining_sec !== undefined) {
          setTimeLeft(sessionInfo.remaining_sec);
        } else if (loadedAss?.time_limit_min) {
          setTimeLeft(loadedAss.time_limit_min * 60);
        }
        try {
          const savedDraft = localStorage.getItem(draftKey);
          if (savedDraft) {
            setAnswers(JSON.parse(savedDraft) as Record<number, ExamAnswerValue>);
          }
        } catch {
          // Ignore malformed draft
        }
      } else {
        toast(res.message || 'Không thể tải bài tập', 'error');
        router.back();
      }
      setIsLoading(false);
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [assignmentId, draftKey, router, toast]);

  const handleFinalSubmit = useCallback(async () => {
    setShowConfirmModal(false);
    setIsSubmitting(true);

    const timeSpentSec = assignment?.time_limit_min
      ? assignment.time_limit_min * 60 - (timeLeftRef.current || 0)
      : 0;
    const res = await submitAssignmentAction(
      assignmentId,
      answersRef.current,
      timeSpentSec,
      examSessionId
    );

    if (res.success && res.data) {
      clearDraft();
      setResultData({
        correctCount: res.data.correctCount,
        totalQuestions: res.data.totalQuestions,
        needsManualGrading: res.data.needsManualGrading,
      });
    } else {
      toast(res.message || 'Lỗi khi nộp bài', 'error');
    }
    setIsSubmitting(false);
  }, [assignment, assignmentId, examSessionId, clearDraft, toast]);

  const hasTimeLimit = Boolean(assignment?.time_limit_min);
  useEffect(() => {
    if (!hasTimeLimit || resultData || isLoading) return;
    const timerId = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 0) return prev;
        if (prev === 1 && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          void handleFinalSubmit();
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [hasTimeLimit, resultData, isLoading, handleFinalSubmit]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleAnswerSelect = (questionId: number, answerValue: ExamAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answerValue }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 w-full flex items-center justify-center font-bold text-xl sm:text-2xl text-sky-500 animate-pulse">
        ⏳ Đang tải đề thi...
      </div>
    );
  }

  if (resultData) {
    return (
      <ExamResultView
        resultData={resultData}
        onBackToClass={() => router.push(`/classes/${assignment?.class_id}`)}
      />
    );
  }

  if (assignment && assignment.assignment_type !== 'homework' && !examStarted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 border-2 border-sky-100 shadow-lg text-center space-y-5">
          <div className="text-5xl">🛡️</div>
          <h1 className="text-2xl font-black text-gray-800">{assignment.title}</h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Bài thi áp dụng chế độ giám sát nghiêm ngặt: không chuyển tab, không mở DevTools, không
            sao chép đề bài. Vi phạm 3 lần sẽ tự động hủy bài thi 0 điểm.
          </p>
          <button
            type="button"
            onClick={() => {
              setExamStarted(true);
              void requestFullscreen();
            }}
            className="w-full min-h-[48px] py-3 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl transition-colors"
          >
            Bắt đầu làm bài (Toàn màn hình)
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = questions.filter(
    (q) => answers[q.question_id] !== undefined && answers[q.question_id] !== ''
  ).length;

  return (
    <div className={`min-h-screen bg-gray-50 w-full pt-4 sm:pt-8 select-none ${isExamMode ? 'relative' : ''}`}>
      {isExamMode && (
        <div className="fixed inset-0 pointer-events-none z-10 flex flex-wrap items-center justify-around opacity-[0.03] select-none overflow-hidden">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="text-xl font-black text-gray-800 -rotate-25 m-10">
              SelfMOOC Anti-Cheat System
            </div>
          ))}
        </div>
      )}

      {/* MOBILE STICKY COMPACT EXAM BAR (< lg) */}
      <div className="lg:hidden sticky top-2 z-30 mx-2 mb-4 bg-white/95 backdrop-blur-md border-2 border-sky-100 rounded-2xl p-3 shadow-md flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          {timeLeft !== null && (
            <span
              className={`font-mono font-black text-base px-2.5 py-1 rounded-xl ${
                timeLeft < 300 ? 'bg-rose-50 text-rose-600' : 'bg-sky-50 text-sky-600'
              }`}
            >
              ⏱️ {formatTime(timeLeft)}
            </span>
          )}
          <span className="text-xs font-bold text-gray-600 truncate">
            {answeredCount}/{questions.length} câu
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMobileNav((prev) => !prev)}
            className="min-h-[38px] px-3 py-1.5 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl"
          >
            {showMobileNav ? 'Ẩn bảng câu' : 'Bảng câu'}
          </button>
          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            disabled={isSubmitting}
            className="min-h-[38px] px-3 py-1.5 bg-emerald-500 text-white font-black text-xs rounded-xl"
          >
            Nộp bài
          </button>
        </div>
      </div>

      {showMobileNav && (
        <div className="lg:hidden mx-2 mb-4 relative z-20">
          <ExamNavigator
            questions={questions}
            answers={answers}
            timeLeft={timeLeft}
            isHomework={assignment?.assignment_type === 'homework'}
            isFullscreen={isFullscreen}
            isSubmitting={isSubmitting}
            onRequestFullscreen={requestFullscreen}
            onOpenSubmit={() => setShowConfirmModal(true)}
            formatTime={formatTime}
          />
        </div>
      )}

      <div className="max-w-[1600px] mx-auto pb-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start px-2 sm:px-4 lg:px-8 relative z-20">
        <div className="hidden lg:block lg:col-span-3 lg:sticky lg:top-8">
          <ExamNavigator
            questions={questions}
            answers={answers}
            timeLeft={timeLeft}
            isHomework={assignment?.assignment_type === 'homework'}
            isFullscreen={isFullscreen}
            isSubmitting={isSubmitting}
            onRequestFullscreen={requestFullscreen}
            onOpenSubmit={() => setShowConfirmModal(true)}
            formatTime={formatTime}
          />
        </div>

        <div className="lg:col-span-9 space-y-5 sm:space-y-6">
          <div className="bg-white rounded-3xl p-5 sm:p-8 border-2 border-sky-100 shadow-xs">
            <h1 className="text-xl sm:text-2xl font-black text-gray-800 mb-2">
              {assignment?.title}
            </h1>
            <p className="text-gray-500 text-sm font-medium leading-relaxed">
              {assignment?.description}
            </p>
          </div>

          <div className="space-y-5 sm:space-y-6">
            {questions.map((q, index) => (
              <ExamQuestionCard
                key={q.question_id}
                question={q}
                index={index}
                answer={answers[q.question_id]}
                onSelect={handleAnswerSelect}
              />
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={showCheatWarning}
        onClose={() => setShowCheatWarning(false)}
        title="CẢNH BÁO VI PHẠM!"
        maxWidth="sm"
      >
        <div className="text-center">
          <div className="text-5xl mb-3">🚨</div>
          <p className="text-gray-600 font-medium text-sm mb-3">
            {currentCheatReason ||
              lastReason ||
              'Hệ thống phát hiện hành vi nghi vấn gian lận thi cử.'}
          </p>
          <div className="text-rose-600 font-black mb-5 bg-rose-50 py-3 px-4 rounded-2xl border border-rose-200 text-sm">
            Vi phạm lần {violationCount}/3. Lần thứ 3 bài thi sẽ tự động bị hủy và gán 0 điểm!
          </div>
          <button
            type="button"
            onClick={() => setShowCheatWarning(false)}
            className="w-full min-h-[44px] py-3 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-xl transition-colors"
          >
            TÔI ĐÃ HIỂU VÀ SẼ KHÔNG TÁI PHẠM
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={showConfirmModal}
        title="Chốt nộp bài?"
        description="Hệ thống sẽ ghi nhận kết quả ngay lập tức và bạn không thể sửa lại đáp án."
        confirmLabel="Nộp bài ngay"
        cancelLabel="Làm tiếp"
        variant="primary"
        isLoading={isSubmitting}
        onConfirm={handleFinalSubmit}
        onCancel={() => setShowConfirmModal(false)}
      />
    </div>
  );
}
