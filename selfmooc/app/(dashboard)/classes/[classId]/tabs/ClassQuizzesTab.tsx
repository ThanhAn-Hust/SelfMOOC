'use client';

import { useEffect, useState, useCallback } from 'react';
import { Calendar, Clock, FileText, HelpCircle, Pencil, Plus, RotateCw, X } from 'lucide-react';
import { getCourseQuestionsAction } from '@/modules/courses/controller/question.action';
import { createAssignmentAction, getClassAssignmentsAction, getCourseIdOfClassAction, updateAssignmentAction, getAssignmentSelectedQuestionsAction } from '@/modules/assignments/controller/assignment.action';
import type { AssignmentDTO, QuestionDTO } from '@/lib/types';

export default function ClassQuizzesTab({ classId }: { classId: number }) {
  const [assignments, setAssignments] = useState<AssignmentDTO[]>([]);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [courseQuestions, setCourseQuestions] = useState<QuestionDTO[]>([]);
  const [selectedQIds, setSelectedQIds] = useState<number[]>([]);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<AssignmentDTO | null>(null);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadAssignments = useCallback(async () => {
    setIsLoading(true);
    const res = await getClassAssignmentsAction(classId);
    if (res.success) setAssignments(res.data as AssignmentDTO[]);
    setIsLoading(false);
  }, [classId]);

  useEffect(() => {
    let cancelled = false;
    getClassAssignmentsAction(classId).then((res) => {
      if (cancelled) return;
      if (res.success) setAssignments(res.data as AssignmentDTO[]);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [classId]);

  const handleOpenQuizModal = async () => {
    setIsQuizModalOpen(true);
    setEditingAssignment(null);
    setSelectedQIds([]);
    const courseRes = await getCourseIdOfClassAction(classId);
    if (courseRes.success && courseRes.courseId) {
      const qRes = await getCourseQuestionsAction(courseRes.courseId);
      if (qRes.success) setCourseQuestions(qRes.data as QuestionDTO[]);
    }
  };

  const handleEditAssignment = async (ass: AssignmentDTO) => {
    setIsQuizModalOpen(true);
    setEditingAssignment(ass);
    const courseRes = await getCourseIdOfClassAction(classId);
    if (courseRes.success && courseRes.courseId) {
      const qRes = await getCourseQuestionsAction(courseRes.courseId);
      if (qRes.success) setCourseQuestions(qRes.data as QuestionDTO[]);
    }
    const selectedRes = await getAssignmentSelectedQuestionsAction(ass.assignment_id);
    if (selectedRes.success) setSelectedQIds(selectedRes.data);
  };

  const handleToggleQuestion = (qId: number) => {
    setSelectedQIds(prev => prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId]);
  };

  const handleSubmitQuizForm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingQuiz(true);
    setMessage('');
    try {
      const formData = new FormData(e.currentTarget);
      formData.append('class_id', classId.toString());
      let res;
      if (editingAssignment) {
        res = await updateAssignmentAction(editingAssignment.assignment_id, formData, selectedQIds);
      } else {
        res = await createAssignmentAction(formData, selectedQIds);
      }
      setMessage(res.message);
      if (res.success) {
        loadAssignments();
        setTimeout(() => {
          setIsQuizModalOpen(false);
          setEditingAssignment(null);
          setMessage('');
        }, 1500);
      }
    } catch {
      setMessage('Đã xảy ra lỗi hệ thống khi lưu.');
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-lg font-semibold text-[var(--ink-primary)] flex items-center gap-2">
          <FileText className="w-5 h-5 text-[var(--brand-primary)]" strokeWidth={1.75} />
          <span>Bài tập giao cho lớp</span>
        </h2>
        <button
          type="button"
          onClick={handleOpenQuizModal}
          className="min-h-[40px] px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Soạn bài tập mới</span>
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-sm text-[var(--ink-muted)]">
          Đang tải bài tập...
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
          <FileText className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
          <h3 className="text-base font-semibold text-[var(--ink-primary)]">
            Chưa có bài tập nào được giao
          </h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assignments.map((ass) => (
            <div
              key={ass.assignment_id}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors relative"
            >
              <button
                type="button"
                onClick={() => handleEditAssignment(ass)}
                className="absolute top-4 right-4 w-8 h-8 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                title="Sửa bài tập"
              >
                <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>

              <div className="flex items-center gap-3 mb-4 pr-10">
                <div className="w-10 h-10 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-sm)] flex items-center justify-center font-semibold shrink-0">
                  Q
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-[var(--ink-primary)] text-base truncate">
                    {ass.title}
                  </h3>
                  <p className="text-xs font-medium uppercase text-[var(--brand-primary)]">
                    {ass.assignment_type}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-[var(--ink-secondary)] bg-[var(--bg-canvas)] p-3.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                  <span>
                    Thời gian:{' '}
                    <strong className="text-[var(--ink-primary)]">
                      {ass.time_limit_min ? `${ass.time_limit_min} phút` : 'Không giới hạn'}
                    </strong>
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <HelpCircle className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                  <span>
                    Số câu hỏi:{' '}
                    <strong className="text-[var(--brand-primary)]">{ass.question_count} câu</strong>
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <RotateCw className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                  <span>
                    Lần làm:{' '}
                    <strong className="text-[var(--ink-primary)]">
                      {ass.max_attempts ? `Tối đa ${ass.max_attempts} lần` : 'Vô hạn'}
                    </strong>
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                  <span>
                    Hạn chót:{' '}
                    <strong className={ass.due_date ? 'text-[var(--status-danger)]' : 'text-[var(--ink-primary)]'}>
                      {ass.due_date ? new Date(ass.due_date).toLocaleDateString('vi-VN') : 'Không có'}
                    </strong>
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {isQuizModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] w-full max-w-6xl shadow-xl border border-[var(--border-subtle)] flex flex-col max-h-[92vh] overflow-hidden">
            <div className="p-5 bg-[var(--bg-subtle)]/70 border-b border-[var(--border-subtle)] flex justify-between items-center shrink-0">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                {editingAssignment ? 'Chỉnh sửa bài tập' : 'Thiết lập bài tập / đề thi'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsQuizModalOpen(false);
                  setEditingAssignment(null);
                  setMessage('');
                }}
                aria-label="Đóng"
                className="w-9 h-9 rounded-[var(--radius-sm)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmitQuizForm} className="flex-1 overflow-hidden flex flex-col lg:flex-row">
              <div className="w-full lg:w-1/3 p-5 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] overflow-y-auto bg-[var(--bg-canvas)]/50">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                      Tiêu đề bài tập *
                    </label>
                    <input
                      name="title"
                      defaultValue={editingAssignment?.title}
                      required
                      placeholder="VD: Kiểm tra 15 phút Chương 1"
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] text-sm text-[var(--ink-primary)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                        Loại bài
                      </label>
                      <select
                        name="assignment_type"
                        defaultValue={editingAssignment?.assignment_type || 'homework'}
                        className="w-full min-h-[44px] px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
                      >
                        <option value="homework">Bài tập về nhà</option>
                        <option value="quiz">Quiz (Kiểm tra)</option>
                        <option value="midterm">Thi giữa kỳ</option>
                        <option value="final">Thi cuối kỳ</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                        Thời gian (phút)
                      </label>
                      <input
                        name="time_limit_min"
                        defaultValue={editingAssignment?.time_limit_min ?? ''}
                        type="number"
                        placeholder="Vô hạn"
                        className="w-full min-h-[44px] px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                        Lần làm tối đa
                      </label>
                      <input
                        name="max_attempts"
                        defaultValue={editingAssignment?.max_attempts ?? ''}
                        type="number"
                        min="1"
                        placeholder="Vô hạn"
                        className="w-full min-h-[44px] px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--brand-primary)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                        Hạn chót nộp bài
                      </label>
                      <input
                        name="due_date"
                        defaultValue={
                          editingAssignment?.due_date
                            ? new Date(
                                new Date(editingAssignment.due_date).getTime() -
                                  new Date().getTimezoneOffset() * 60000
                              )
                                .toISOString()
                                .slice(0, 16)
                            : ''
                        }
                        type="datetime-local"
                        className="w-full min-h-[44px] px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                      Lời dặn dò
                    </label>
                    <textarea
                      name="description"
                      defaultValue={editingAssignment?.description ?? ''}
                      rows={3}
                      placeholder="Chú ý làm bài cẩn thận..."
                      className="w-full px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none resize-none focus:border-[var(--brand-primary)]"
                    />
                  </div>

                  {message && (
                    <div
                      className={`p-3 rounded-[var(--radius-md)] text-sm font-medium text-center ${
                        message.includes('thành công')
                          ? 'bg-emerald-50 text-[var(--status-success)] border border-emerald-200'
                          : 'bg-rose-50 text-[var(--status-danger)] border border-rose-200'
                      }`}
                    >
                      {message}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingQuiz}
                    className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
                  >
                    {isSubmittingQuiz
                      ? 'Đang lưu...'
                      : editingAssignment
                        ? `Lưu thay đổi (${selectedQIds.length} câu)`
                        : `Giao bài (${selectedQIds.length} câu)`}
                  </button>
                </div>
              </div>

              <div className="w-full lg:w-2/3 p-5 overflow-y-auto bg-[var(--bg-surface)]">
                <div className="flex justify-between items-center mb-4 pb-3 border-b border-[var(--border-subtle)]">
                  <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                    Ngân hàng đề của khóa học
                  </h3>
                  <span className="px-3 py-1 bg-[var(--brand-tint)] text-[var(--brand-primary)] font-medium rounded-full text-xs">
                    Đã chọn: {selectedQIds.length} câu
                  </span>
                </div>

                {courseQuestions.length === 0 ? (
                  <div className="text-center py-16 text-sm text-[var(--ink-muted)] border border-dashed border-[var(--border-strong)] rounded-[var(--radius-lg)]">
                    Chưa có câu hỏi nào trong khóa học này. Hãy thêm câu hỏi ở mục Quản lý môn học.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {courseQuestions.map((q) => (
                      <label
                        key={q.question_id}
                        className={`flex items-start gap-3.5 p-4 rounded-[var(--radius-md)] border cursor-pointer transition-colors ${
                          selectedQIds.includes(q.question_id)
                            ? 'bg-[var(--brand-tint)]/50 border-[var(--brand-primary)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)]/50'
                        }`}
                      >
                        <div className="pt-0.5">
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-[var(--brand-primary)] cursor-pointer"
                            checked={selectedQIds.includes(q.question_id)}
                            onChange={() => handleToggleQuestion(q.question_id)}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex gap-2 mb-1.5">
                            <span className="px-2 py-0.5 bg-[var(--bg-subtle)] text-xs font-medium rounded-[var(--radius-sm)] text-[var(--ink-secondary)]">
                              Chương {q.chapter || '?'}
                            </span>
                            <span className="px-2 py-0.5 bg-[var(--brand-tint)] text-xs font-medium rounded-[var(--radius-sm)] text-[var(--brand-primary)]">
                              Độ khó: {q.difficulty}
                            </span>
                          </div>
                          <p className="font-medium text-[var(--ink-primary)] text-sm leading-relaxed line-clamp-3">
                            {q.content?.text || 'Nội dung câu hỏi...'}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}