'use client';

import Image from 'next/image';
import { useEffect, useState, useCallback } from 'react';
import { FileSpreadsheet, Keyboard, Upload, User, Users, X } from 'lucide-react';
import { getClassStudentsAction, removeStudentAction } from '@/modules/classes/controller/class.action';
import { addStudentsToClassAction } from '@/modules/classes/controller/enrollment.action';
import { useToast } from '@/app/components/ui/ToastProvider';

interface ClassStudentItem {
  student_id: number;
  student_code: string;
  name: string;
  email?: string;
  avatar_url?: string | null;
}

export default function ClassStudentsTab({ classId }: { classId: number }) {
  const { toast } = useToast();
  const [students, setStudents] = useState<ClassStudentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedExcel, setSelectedExcel] = useState<File | null>(null);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    const res = await getClassStudentsAction(classId);
    if (res.success) setStudents(res.data as ClassStudentItem[]);
    setIsLoading(false);
  }, [classId]);

  useEffect(() => {
    let cancelled = false;
    getClassStudentsAction(classId).then((res) => {
      if (cancelled) return;
      if (res.success) setStudents(res.data as ClassStudentItem[]);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [classId]);

  const handleRemoveStudent = async (studentId: number) => {
    const res = await removeStudentAction(classId, studentId);
    if (res.success) {
      setStudents((prev) => prev.filter((s) => s.student_id !== studentId));
      toast(res.message || 'Đã xóa học sinh khỏi lớp', 'success');
    } else {
      toast(res.message || 'Lỗi khi xóa học sinh', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-5">
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 border border-[var(--border-subtle)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-3.5 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
            <span>Nhập mã thủ công</span>
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setIsAdding(true);
              const fd = new FormData(e.currentTarget);
              const res = await addStudentsToClassAction(classId, 'manual', {
                student_code: fd.get('student_code'),
              });
              setMessage(res.message);
              if (res.success) loadStudents();
              setIsAdding(false);
            }}
            className="space-y-3"
          >
            <input
              name="student_code"
              required
              placeholder="Nhập MSSV..."
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] font-mono uppercase focus:border-[var(--brand-primary)] outline-none"
            />
            <button
              type="submit"
              disabled={isAdding}
              className="w-full min-h-[42px] py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
            >
              Thêm học sinh
            </button>
          </form>
        </div>

        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 border border-[var(--border-subtle)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-1 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
            <span>Import Excel</span>
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mb-3.5">
            File cần có cột: MSSV, HoTen
          </p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setIsAdding(true);
              const fd = new FormData(e.currentTarget);
              const res = await addStudentsToClassAction(classId, 'excel', fd.get('file'));
              setMessage(res.message);
              if (res.success) {
                loadStudents();
                setSelectedExcel(null);
                (e.target as HTMLFormElement).reset();
              }
              setIsAdding(false);
            }}
            className="space-y-3.5"
          >
            <div
              className={`relative border border-dashed rounded-[var(--radius-md)] p-4 text-center transition-colors bg-[var(--bg-canvas)] ${
                selectedExcel
                  ? 'border-[var(--status-success)] bg-emerald-50/60'
                  : 'border-[var(--border-strong)] hover:border-[var(--brand-primary)]'
              }`}
            >
              <input
                type="file"
                name="file"
                accept=".xlsx, .xls"
                required
                className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer"
                onChange={(e) =>
                  setSelectedExcel(
                    e.target.files && e.target.files.length > 0 ? e.target.files[0] : null
                  )
                }
              />
              {selectedExcel ? (
                <div className="flex flex-col items-center justify-center">
                  <FileSpreadsheet className="w-6 h-6 mb-1 text-[var(--status-success)]" strokeWidth={1.75} />
                  <p className="text-sm font-medium text-[var(--status-success)] line-clamp-1 px-2">
                    {selectedExcel.name}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                    {(selectedExcel.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-[var(--ink-muted)]">
                  <Upload className="w-6 h-6 mb-1" strokeWidth={1.75} />
                  <p className="text-xs font-medium">Bấm để chọn file .xlsx</p>
                </div>
              )}
            </div>

            {message && (
              <div className="text-xs font-medium text-center text-[var(--brand-primary)] bg-[var(--brand-tint)] py-2 px-3 rounded-[var(--radius-sm)]">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={isAdding || !selectedExcel}
              className="w-full min-h-[42px] py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
            >
              Tải lên danh sách
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-2">
        {isLoading ? (
          <div className="text-center py-12 text-sm text-[var(--ink-muted)]">
            Đang tải danh sách lớp...
          </div>
        ) : students.length === 0 ? (
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
            <Users className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <p className="text-sm text-[var(--ink-muted)]">
              Lớp học này chưa có học sinh nào.
            </p>
          </div>
        ) : (
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
            <div className="bg-[var(--bg-subtle)]/50 p-4 border-b border-[var(--border-subtle)] flex justify-between items-center">
              <span className="text-[var(--ink-secondary)] text-sm">
                Sĩ số hiện tại:{' '}
                <strong className="text-[var(--brand-primary)] tabular-nums">{students.length}</strong>
              </span>
            </div>
            <div className="p-4 space-y-2.5">
              {students.map((student) => (
                <div
                  key={student.student_id}
                  className="bg-[var(--bg-surface)] rounded-[var(--radius-md)] p-3.5 border border-[var(--border-subtle)] flex items-center justify-between gap-3 hover:border-[var(--brand-primary)] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-full overflow-hidden flex items-center justify-center shrink-0">
                      {student.avatar_url ? (
                        <Image
                          src={student.avatar_url}
                          alt={student.name}
                          width={40}
                          height={40}
                          unoptimized
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-sm text-[var(--ink-primary)] truncate">
                        {student.name}
                      </h3>
                      <p className="text-xs font-mono text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2 py-0.5 rounded-[var(--radius-sm)] mt-0.5 inline-block">
                        {student.student_code}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveStudent(student.student_id)}
                    className="w-8 h-8 rounded-[var(--radius-sm)] bg-rose-50 text-[var(--status-danger)] flex items-center justify-center hover:bg-[var(--status-danger)] hover:text-white transition-colors shrink-0"
                    title="Xóa khỏi lớp"
                  >
                    <X className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}