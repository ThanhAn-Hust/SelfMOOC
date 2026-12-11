'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { BookOpen, Eye, EyeOff, FolderOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { matchesVietnamese } from '@/lib/search';
import {
  getMyCoursesAction,
  createCourseAction,
  updateCourseAction,
  deleteCourseAction,
  togglePublishAction,
} from '@/modules/courses/controller/course.action';
import { ConfirmDialog } from '@/app/components/ui/ConfirmDialog';
import { Modal } from '@/app/components/ui/Modal';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { CourseDTO } from '@/lib/types';

export default function TeacherCoursesPage() {
  const { toast } = useToast();
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseDTO | null>(null);
  const [confirmDeleteCourse, setConfirmDeleteCourse] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadCourses = useCallback(async () => {
    const res = await getMyCoursesAction();
    if (res.success) setCourses(res.data as CourseDTO[]);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getMyCoursesAction().then((res) => {
      if (cancelled) return;
      if (res.success) setCourses(res.data as CourseDTO[]);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const openCreateModal = () => {
    setEditingCourse(null);
    setIsModalOpen(true);
  };

  const openEditModal = (course: CourseDTO) => {
    setEditingCourse(course);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const result = editingCourse
      ? await updateCourseAction(formData)
      : await createCourseAction(formData);

    toast(result.message, result.success ? 'success' : 'error');
    if (result.success) {
      await loadCourses();
      setIsModalOpen(false);
    }
    setIsSubmitting(false);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteCourse) return;
    setIsDeleting(true);
    const res = await deleteCourseAction(confirmDeleteCourse.id);
    if (res.success) {
      setCourses((prev) => prev.filter((c) => c.course_id !== confirmDeleteCourse.id));
      toast(res.message || 'Đã xóa môn học', 'success');
    } else {
      toast(res.message || 'Lỗi khi xóa môn học', 'error');
    }
    setIsDeleting(false);
    setConfirmDeleteCourse(null);
  };

  const handleTogglePublish = async (courseId: number, currentStatus: boolean) => {
    setCourses((prev) =>
      prev.map((c) => (c.course_id === courseId ? { ...c, is_published: !currentStatus } : c))
    );
    const res = await togglePublishAction(courseId, !currentStatus);
    if (!res.success) {
      toast(res.message || 'Không thể cập nhật trạng thái', 'error');
      await loadCourses();
    }
  };

  const filteredCourses = courses.filter(
    (c) => matchesVietnamese(c.name, searchQuery) || matchesVietnamese(c.code, searchQuery)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Quản lý môn học
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Thiết kế chương trình học, tài liệu và ngân hàng câu hỏi.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors duration-150 ease-out inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Tạo môn mới</span>
        </button>
      </div>

      {courses.length > 0 && (
        <div className="relative max-w-sm">
          <Search
            className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm môn học hoặc mã môn..."
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
          />
        </div>
      )}

      {isLoading ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] p-12 text-center text-sm text-[var(--ink-muted)]">
          Đang tải danh sách môn học...
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
          <FolderOpen className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
          <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">
            Chưa có môn học nào
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Bấm &ldquo;Tạo môn mới&rdquo; để bắt đầu xây dựng khóa học đầu tiên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCourses.map((course) => (
            <article
              key={course.course_id}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors duration-150 ease-out flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <span className="text-xs font-mono tabular-nums font-medium text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2 py-0.5 rounded-[var(--radius-sm)] truncate">
                      {course.code}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(course.course_id, course.is_published)}
                      title={course.is_published ? 'Đang mở cho học sinh' : 'Đang ẩn'}
                      className={`min-h-[34px] px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium inline-flex items-center gap-1 transition-colors duration-150 ease-out ${
                        course.is_published
                          ? 'bg-emerald-50 text-[var(--status-success)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {course.is_published ? (
                        <>
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Mở</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Ẩn</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteCourse({ id: course.course_id, name: course.name })
                      }
                      aria-label={`Xóa môn ${course.name}`}
                      className="w-8 h-8 rounded-[var(--radius-sm)] text-[var(--ink-muted)] hover:text-[var(--status-danger)] hover:bg-rose-50 flex items-center justify-center transition-colors duration-150 ease-out"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--ink-primary)] line-clamp-1">
                    {course.name}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)] line-clamp-2 mt-1 leading-relaxed min-h-[40px]">
                    {course.description || 'Chưa có mô tả cho môn học này.'}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3 bg-[var(--bg-canvas)]/60 border-t border-[var(--border-subtle)] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(course)}
                  className="flex-1 min-h-[38px] py-1.5 px-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] text-sm font-medium rounded-[var(--radius-sm)] transition-colors duration-150 ease-out inline-flex items-center justify-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Sửa</span>
                </button>
                <Link
                  href={`/courses/${course.course_id}`}
                  className="flex-1 min-h-[38px] py-1.5 px-3 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-sm)] transition-colors duration-150 ease-out inline-flex items-center justify-center"
                >
                  Chi tiết
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCourse ? 'Chỉnh sửa môn học' : 'Tạo môn học mới'}
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {editingCourse && (
            <input type="hidden" name="course_id" value={editingCourse.course_id} />
          )}

          <div>
            <label className="block text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Tên môn học
            </label>
            <input
              name="name"
              defaultValue={editingCourse?.name ?? ''}
              required
              placeholder="VD: Toán lớp 5"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Mã môn học
            </label>
            <input
              name="code"
              defaultValue={editingCourse?.code ?? ''}
              required
              placeholder="VD: TOAN05"
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Mô tả ngắn
            </label>
            <textarea
              name="description"
              defaultValue={editingCourse?.description ?? ''}
              rows={3}
              placeholder="Giới thiệu đôi nét về môn học..."
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-semibold rounded-[var(--radius-md)] transition-colors duration-150 ease-out disabled:opacity-50"
          >
            {isSubmitting ? 'Đang lưu...' : editingCourse ? 'Lưu thay đổi' : 'Tạo môn học'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteCourse !== null}
        title="Xóa môn học"
        description={`Bạn có chắc chắn muốn xóa môn "${confirmDeleteCourse?.name ?? ''}" không? Mọi dữ liệu liên quan sẽ bị mất vĩnh viễn.`}
        confirmLabel="Xóa môn học"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteCourse(null)}
      />
    </div>
  );
}
