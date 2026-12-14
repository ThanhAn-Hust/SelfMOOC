'use client';

import Image from 'next/image';
import { useEffect, useState, useCallback } from 'react';
import { ArrowRight, BookOpen, Plus, User } from 'lucide-react';
import { linkChildAction } from '@/modules/family/controller/family.action';
import {
  getMyChildrenLearningAction,
  getStudentClassGradesAction,
} from '@/modules/courses/controller/course.action';
import ClassScheduleBadge from '@/app/components/ClassScheduleBadge';
import { Modal } from '@/app/components/ui/Modal';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { ChildLearningDTO, StudentGradeDTO } from '@/lib/types';

type ChildCourse = ChildLearningDTO['courses'][number];

export default function FamilyPage() {
  const { toast } = useToast();
  const [childrenData, setChildrenData] = useState<ChildLearningDTO[]>([]);
  const [activeStudentId, setActiveStudentId] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isLinking, setIsLinking] = useState(false);

  const [selectedCourse, setSelectedCourse] = useState<ChildCourse | null>(null);
  const [courseGrades, setCourseGrades] = useState<StudentGradeDTO[]>([]);
  const [isLoadingGrades, setIsLoadingGrades] = useState(false);

  const loadFamilyData = useCallback(async () => {
    setIsLoading(true);
    const res = await getMyChildrenLearningAction();
    if (res.success) {
      const data = res.data as ChildLearningDTO[];
      setChildrenData(data);
      if (data.length > 0) {
        setActiveStudentId((prev) => prev ?? data[0].student_id);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getMyChildrenLearningAction().then((res) => {
      if (cancelled) return;
      if (res.success) {
        const data = res.data as ChildLearningDTO[];
        setChildrenData(data);
        if (data.length > 0) {
          setActiveStudentId((prev) => prev ?? data[0].student_id);
        }
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLinkChild = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLinking(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const result = await linkChildAction(formData);

    toast(result.message, result.success ? 'success' : 'error');
    if (result.success) {
      form.reset();
      await loadFamilyData();
    }
    setIsLinking(false);
  };

  const handleViewGrades = async (course: ChildCourse, studentId: number) => {
    setSelectedCourse(course);
    setIsLoadingGrades(true);
    const res = await getStudentClassGradesAction(studentId, course.class_id);
    if (res.success) {
      setCourseGrades(res.data as StudentGradeDTO[]);
    }
    setIsLoadingGrades(false);
  };

  const getAverage = (types: string[]) => {
    const validGrades = courseGrades.filter(
      (g) => types.includes(g.assignment_type) && g.grade !== null
    );
    if (validGrades.length === 0) return '-';
    const sum = validGrades.reduce((acc, curr) => acc + Number(curr.grade), 0);
    return (sum / validGrades.length).toFixed(1);
  };

  const activeChild = childrenData.find((c) => c.student_id === activeStudentId);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Gia đình của tôi
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Kết nối tài khoản học sinh để theo dõi lớp học và bảng điểm.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)]">
            <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Thêm thành viên</span>
            </h2>
            <form onSubmit={handleLinkChild} className="space-y-3.5">
              <input
                name="student_code"
                required
                placeholder="Mã học sinh (VD: HS123)"
                className="w-full min-h-[44px] px-3.5 py-2.5 border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] font-mono uppercase text-sm outline-none"
              />
              <select
                name="relationship"
                required
                className="w-full min-h-[44px] px-3.5 py-2.5 border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] bg-[var(--bg-surface)] text-sm outline-none"
              >
                <option value="mother">Mẹ</option>
                <option value="father">Bố</option>
                <option value="guardian">Người giám hộ</option>
              </select>
              <button
                type="submit"
                disabled={isLinking}
                className="w-full min-h-[44px] py-2.5 text-white text-sm font-medium rounded-[var(--radius-md)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 transition-colors"
              >
                {isLinking ? 'Đang kết nối...' : 'Kết nối học sinh'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2 flex gap-4 overflow-x-auto pb-2 custom-scrollbar items-center">
          {isLoading ? (
            <div className="text-sm text-[var(--ink-muted)]">
              Đang tải dữ liệu gia đình...
            </div>
          ) : childrenData.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-8 w-full text-center border border-dashed border-[var(--border-strong)]">
              <User className="w-7 h-7 mx-auto mb-2 text-[var(--ink-muted)]" strokeWidth={1.75} />
              <p className="text-sm text-[var(--ink-muted)]">
                Chưa có học sinh nào được liên kết. Nhập mã học sinh để kết nối.
              </p>
            </div>
          ) : (
            childrenData.map((child) => {
              const isActive = activeStudentId === child.student_id;
              return (
                <button
                  type="button"
                  key={child.student_id}
                  onClick={() => setActiveStudentId(child.student_id)}
                  className={`min-w-[210px] text-left cursor-pointer rounded-[var(--radius-lg)] p-4 transition-colors border flex items-center gap-3.5 shrink-0 ${
                    isActive
                      ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)]/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full flex items-center justify-center bg-[var(--bg-subtle)] text-[var(--brand-primary)] overflow-hidden shrink-0">
                    {child.student_avatar ? (
                      <Image
                        src={child.student_avatar}
                        width={44}
                        height={44}
                        unoptimized
                        className="w-full h-full object-cover rounded-full"
                        alt={child.student_name}
                      />
                    ) : (
                      <User className="w-5 h-5" strokeWidth={1.75} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm truncate text-[var(--ink-primary)]">
                      {child.student_name}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      {child.courses.length} lớp học
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {activeChild && (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Tiến độ của <span className="text-[var(--brand-primary)]">{activeChild.student_name}</span>
            </h2>
          </div>

          {activeChild.courses.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-[var(--ink-muted)]">
                Học sinh chưa đăng ký lớp học nào.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeChild.courses.map((course) => (
                <button
                  type="button"
                  key={`${course.class_id}-${course.course_id}`}
                  onClick={() => handleViewGrades(course, activeChild.student_id)}
                  className="text-left bg-[var(--bg-canvas)] cursor-pointer rounded-[var(--radius-md)] p-4 border border-[var(--border-subtle)] flex items-start gap-3.5 hover:border-[var(--brand-primary)] transition-colors group"
                >
                  <div className="w-10 h-10 rounded-[var(--radius-sm)] flex items-center justify-center bg-[var(--brand-tint)] text-[var(--brand-primary)] shrink-0 mt-0.5">
                    <BookOpen className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="font-semibold text-[var(--ink-primary)] text-base leading-snug group-hover:text-[var(--brand-primary)] truncate">
                      {course.course_name}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] truncate">
                      Lớp: {course.class_name}
                    </p>
                    <div>
                      <ClassScheduleBadge classId={course.class_id} />
                    </div>
                    <div className="pt-1 text-xs font-medium text-[var(--brand-primary)] inline-flex items-center gap-1">
                      <span>Xem bảng điểm</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(selectedCourse)}
        onClose={() => setSelectedCourse(null)}
        title={selectedCourse ? `Bảng điểm — ${selectedCourse.course_name}` : 'Bảng điểm'}
        maxWidth="xl"
      >
        {isLoadingGrades ? (
          <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
            Đang tải dữ liệu bảng điểm...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
              <div className="bg-[var(--brand-tint)] border border-[var(--brand-primary)]/15 p-4 rounded-[var(--radius-md)] text-center">
                <p className="text-xs font-medium text-[var(--brand-primary)] uppercase mb-1">
                  TB Bài tập VN
                </p>
                <p className="text-2xl font-semibold text-[var(--brand-primary)] tabular-nums">
                  {getAverage(['homework', 'practice'])}
                </p>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-[var(--radius-md)] text-center">
                <p className="text-xs font-medium text-[var(--status-warning)] uppercase mb-1">
                  TB Quiz (15p)
                </p>
                <p className="text-2xl font-semibold text-[var(--status-warning)] tabular-nums">
                  {getAverage(['quiz'])}
                </p>
              </div>
              <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-4 rounded-[var(--radius-md)] text-center">
                <p className="text-xs font-medium text-[var(--ink-secondary)] uppercase mb-1">
                  Giữa / Cuối kỳ
                </p>
                <p className="text-2xl font-semibold text-[var(--ink-primary)] tabular-nums">
                  {getAverage(['midterm', 'final'])}
                </p>
              </div>
            </div>

            <h4 className="font-semibold text-sm text-[var(--ink-primary)] mb-3 border-b border-[var(--border-subtle)] pb-2">
              Lịch sử làm bài
            </h4>
            {courseGrades.length === 0 ? (
              <div className="text-center py-8 text-sm text-[var(--ink-muted)]">
                Học sinh chưa có bài tập nào trong môn này.
              </div>
            ) : (
              <div className="space-y-2.5">
                {courseGrades.map((grade, idx) => (
                  <div
                    key={grade.assignment_id ?? idx}
                    className="flex items-center justify-between gap-3 p-3.5 bg-[var(--bg-canvas)] rounded-[var(--radius-md)] border border-[var(--border-subtle)]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[var(--ink-primary)] truncate">
                        {grade.title}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] uppercase">
                          {grade.assignment_type}
                        </span>
                        {grade.grade === null && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-[var(--radius-sm)] bg-amber-50 text-[var(--status-warning)] border border-amber-200">
                            Chưa chấm / Chưa nộp
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span
                        className={`text-lg font-semibold ${
                          grade.grade !== null
                            ? Number(grade.grade) >= 8
                              ? 'text-[var(--status-success)]'
                              : Number(grade.grade) >= 5
                                ? 'text-[var(--status-warning)]'
                                : 'text-[var(--status-danger)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {grade.grade !== null ? Number(grade.grade).toFixed(2) : '-'}
                      </span>
                      {grade.grade !== null && (
                        <span className="text-xs text-[var(--ink-muted)]">/10</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
