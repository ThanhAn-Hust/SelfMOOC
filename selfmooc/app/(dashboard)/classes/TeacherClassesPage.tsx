'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { ArrowRight, BookOpen, GraduationCap, Plus, Users } from 'lucide-react';
import { getMyClassesListAction, createNewClassAction } from '@/modules/classes/controller/class.action';
import { getMyCoursesAction } from '@/modules/courses/controller/course.action';
import ClassScheduleBadge from '@/app/components/ClassScheduleBadge';
import { Modal } from '@/app/components/ui/Modal';
import type { ClassDTO, CourseDTO } from '@/lib/types';

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState<ClassDTO[]>([]);
  const [availableCourses, setAvailableCourses] = useState<CourseDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const [clsRes, crsRes] = await Promise.all([
      getMyClassesListAction(),
      getMyCoursesAction(),
    ]);
    if (clsRes.success) setClasses(clsRes.data as ClassDTO[]);
    if (crsRes.success) setAvailableCourses(crsRes.data as CourseDTO[]);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMyClassesListAction(), getMyCoursesAction()]).then(([clsRes, crsRes]) => {
      if (cancelled) return;
      if (clsRes.success) setClasses(clsRes.data as ClassDTO[]);
      if (crsRes.success) setAvailableCourses(crsRes.data as CourseDTO[]);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    
    const formData = new FormData(e.currentTarget);
    const result = await createNewClassAction(formData);
    
    if (result.success) {
      setMessage(result.message);
      loadData();
      setTimeout(() => {
        setIsModalOpen(false);
        setMessage('');
      }, 1000);
    } else {
      setMessage(result.message);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Quản lý lớp học
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Chọn lớp để quản lý học sinh, bài tập và thông báo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsModalOpen(true);
            setMessage('');
          }}
          className="min-h-[44px] px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Mở lớp mới</span>
        </button>
      </div>

      {isLoading ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-12 text-center text-sm text-[var(--ink-muted)]">
          Đang tải danh sách lớp học...
        </div>
      ) : classes.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
          <GraduationCap className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
          <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">
            Chưa có lớp học nào
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Hãy tạo môn học trước, sau đó bấm &ldquo;Mở lớp mới&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => (
            <div
              key={cls.class_id}
              className="group bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--brand-primary)] min-w-0">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{cls.course_name}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] text-xs font-mono shrink-0">
                    Kỳ {cls.semester} · {cls.academic_year}
                  </span>
                </div>

                <h3 className="text-[19px] font-semibold text-[var(--ink-primary)] leading-snug group-hover:text-[var(--brand-primary)] transition-colors line-clamp-1">
                  {cls.name}
                </h3>

                <ClassScheduleBadge classId={cls.class_id} />
              </div>

              <div className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-xs font-mono">
                    ID #{cls.class_id}
                  </span>
                  <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--brand-tint)] text-[var(--brand-primary)] text-xs font-medium inline-flex items-center gap-1.5 tabular-nums">
                    <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>
                      {cls.student_count}/{cls.max_students} học sinh
                    </span>
                  </span>
                </div>

                <Link
                  href={`/classes/${cls.class_id}`}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Vào lớp học</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title="Mở lớp học mới">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
              Khóa học gốc *
            </label>
            <select
              name="course_id"
              required
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            >
              <option value="">-- Chọn khóa học --</option>
              {availableCourses.map((c) => (
                <option key={c.course_id} value={c.course_id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
              Tên lớp (mã lớp) *
            </label>
            <input
              name="name"
              required
              placeholder="VD: Lớp 10A1 - Học kỳ 1"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                Năm học
              </label>
              <input
                name="academic_year"
                defaultValue="2025-2026"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                Học kỳ
              </label>
              <select
                name="semester"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none bg-[var(--bg-surface)]"
              >
                <option value="1">Học kỳ 1</option>
                <option value="2">Học kỳ 2</option>
                <option value="3">Học kỳ Hè</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
              Sĩ số tối đa
            </label>
            <input
              type="number"
              name="max_students"
              defaultValue={50}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none"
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
            disabled={isSubmitting}
            className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
          >
            {isSubmitting ? 'Đang lưu...' : 'Mở lớp'}
          </button>
        </form>
      </Modal>
    </div>
  );
}