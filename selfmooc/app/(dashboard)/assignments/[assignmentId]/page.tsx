'use client';

import { use, useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Clock, ShieldCheck } from 'lucide-react';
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
        const sessionInfo = (
          res.data as {
            examSession?: { session_id: number; remaining_sec: number | null } | null;
          }
        ).examSession;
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
    if (!hasTimeLimit || resultData || isLoading || !examStarted) return;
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
  }, [hasTimeLimit, resultData, isLoading, examStarted, handleFinalSubmit]);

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
      <div className="min-h-[60vh] w-full flex items-center justify-center text-sm font-medium text-[var(--ink-muted)]">
        Đang tải đề thi...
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
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-6 sm:p-8 border border-[var(--border-subtle)] text-center space-y-5">
          <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h1 className="text-[22px] font-semibold text-[var(--ink-primary)]">
            {assignment.title}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            Bài thi áp dụng chế độ giám sát nghiêm ngặt: không chuyển tab, không mở DevTools, không
            sao chép đề bài. Vi phạm 3 lần sẽ tự động hủy bài thi 0 điểm.
          </p>
          <button
            type="button"
            onClick={() => {
              setExamStarted(true);
              void requestFullscreen();
            }}
            className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-semibold rounded-[var(--radius-md)] transition-colors duration-150 ease-out"
          >
            Bắt đầu làm bài
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = questions.filter(
    (q) => answers[q.question_id] !== undefined && answers[q.question_id] !== ''
  ).length;

  return (
    <div className="max-w-4xl mx-auto pb-12 select-none">
      {/* FOCUS EXAM STICKY TOP BAR */}
      <div className="sticky top-16 z-20 mb-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[15px] sm:text-base font-semibold text-[var(--ink-primary)] truncate">
            {assignment?.title}
          </h1>
          <p className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
            Đã trả lời {answeredCount}/{questions.length} câu
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {timeLeft !== null && (
            <span
              className={`font-mono tabular-nums font-semibold text-sm px-2.5 py-1.5 rounded-[var(--radius-sm)] inline-flex items-center gap-1.5 ${
                timeLeft < 300
                  ? 'bg-rose-50 text-[var(--status-danger)]'
                  : 'bg-[var(--brand-tint)] text-[var(--brand-primary)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
              {formatTime(timeLeft)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowMobileNav((prev) => !prev)}
            className="lg:hidden min-h-[38px] px-3 py-1.5 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium text-xs rounded-[var(--radius-sm)]"
          >
            {showMobileNav ? 'Ẩn bảng' : 'Bảng câu'}
          </button>
          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            disabled={isSubmitting}
            className="min-h-[38px] px-3.5 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold text-xs sm:text-sm rounded-[var(--radius-sm)] transition-colors duration-150 ease-out"
          >
            Nộp bài
          </button>
        </div>
      </div>

      {showMobileNav && (
        <div className="lg:hidden mb-5">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-32">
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

        <div className="lg:col-span-8 space-y-4">
          {assignment?.description && (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-4 sm:p-5 border border-[var(--border-subtle)] text-sm text-[var(--ink-secondary)] leading-relaxed">
              {assignment.description}
            </div>
          )}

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

      <Modal
        open={showCheatWarning}
        onClose={() => setShowCheatWarning(false)}
        title="Cảnh báo vi phạm"
        maxWidth="sm"
      >
        <div className="text-center space-y-4">
          <div className="w-11 h-11 rounded-[var(--radius-md)] bg-rose-50 text-[var(--status-danger)] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <p className="text-[var(--ink-secondary)] text-sm leading-relaxed">
            {currentCheatReason ||
              lastReason ||
              'Hệ thống phát hiện hành vi nghi vấn gian lận thi cử.'}
          </p>
          <div className="text-[var(--status-danger)] font-medium bg-rose-50 py-2.5 px-3 rounded-[var(--radius-md)] border border-[var(--status-danger)]/20 text-xs sm:text-sm font-mono tabular-nums">
            Vi phạm lần {violationCount}/3. Lần thứ 3 bài thi sẽ bị hủy.
          </div>
          <button
            type="button"
            onClick={() => setShowCheatWarning(false)}
            className="w-full min-h-[42px] py-2.5 bg-[var(--status-danger)] text-white text-sm font-semibold rounded-[var(--radius-md)]"
          >
            Tôi đã hiểu
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={showConfirmModal}
        title="Xác nhận nộp bài"
        description="Hệ thống sẽ ghi nhận kết quả ngay lập tức và bạn không thể chỉnh sửa đáp án sau khi nộp."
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
