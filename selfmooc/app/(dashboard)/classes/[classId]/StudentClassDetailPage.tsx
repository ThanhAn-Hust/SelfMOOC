'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  Download,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Inbox,
  Pin,
  RotateCw,
  Video,
} from 'lucide-react';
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
    <div className="max-w-6xl mx-auto pb-10 space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="min-h-[40px] px-3.5 py-2 bg-[var(--bg-surface)] text-[var(--ink-secondary)] text-sm font-medium rounded-[var(--radius-md)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Quay lại</span>
      </button>

      <div className="bg-[var(--brand-primary)] rounded-[var(--radius-lg)] p-5 sm:p-7 text-white flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/15 rounded-[var(--radius-md)] flex items-center justify-center shrink-0">
          <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-[22px] sm:text-[26px] font-semibold leading-tight">
            Không gian lớp học
          </h1>
          <p className="text-sm text-white/80">
            Theo dõi thông báo, bài tập và học liệu của lớp học.
          </p>
          <div className="pt-1">
            <ClassScheduleBadge classId={classId} />
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--border-subtle)] pb-3 overflow-x-auto max-w-full custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-[var(--radius-md)] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
            activeTab === 'announcements'
              ? 'bg-[var(--brand-primary)] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
          }`}
        >
          <Bell className="w-4 h-4" strokeWidth={1.75} />
          <span>Thông báo</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('assignments')}
          className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-[var(--radius-md)] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
            activeTab === 'assignments'
              ? 'bg-[var(--brand-primary)] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
          }`}
        >
          <FileText className="w-4 h-4" strokeWidth={1.75} />
          <span>Bài tập</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`min-h-[42px] px-4 py-2 text-sm font-medium rounded-[var(--radius-md)] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
            activeTab === 'materials'
              ? 'bg-[var(--brand-primary)] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
          }`}
        >
          <BookOpen className="w-4 h-4" strokeWidth={1.75} />
          <span>Học liệu</span>
        </button>
      </div>

      {activeTab === 'announcements' && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center text-sm text-[var(--ink-muted)] py-10">
              Đang tải thông báo...
            </div>
          ) : announcements.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-10 text-center border border-dashed border-[var(--border-strong)]">
              <Inbox className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Chưa có thông báo nào từ giáo viên.
              </p>
            </div>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann._id}
                className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] relative overflow-hidden"
              >
                {ann.is_pinned && (
                  <div className="inline-flex items-center gap-1 bg-[var(--brand-accent-tint)] text-[var(--brand-accent)] font-medium px-2.5 py-0.5 rounded-[var(--radius-sm)] text-xs mb-2">
                    <Pin className="w-3 h-3" strokeWidth={1.75} />
                    <span>Quan trọng</span>
                  </div>
                )}
                <h3 className="text-lg font-semibold text-[var(--ink-primary)] mb-1">
                  {ann.title}
                </h3>
                <p className="text-xs text-[var(--ink-muted)] mb-3 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{formatDate(ann.created_at)}</span>
                </p>
                <div className="text-[var(--ink-secondary)] bg-[var(--bg-canvas)] p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] whitespace-pre-wrap text-sm leading-relaxed">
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
            <div className="text-center text-sm text-[var(--ink-muted)] py-10">
              Đang tải bài tập...
            </div>
          ) : assignments.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-10 text-center border border-dashed border-[var(--border-strong)]">
              <FileText className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Hiện tại chưa có bài tập nào.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {assignments.map((ass) => {
                const isExhausted = Boolean(
                  ass.max_attempts && Number(ass.student_attempts) >= ass.max_attempts
                );

                return (
                  <div
                    key={ass.assignment_id}
                    className={`bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 border transition-colors flex flex-col justify-between gap-4 ${
                      isExhausted
                        ? 'border-[var(--border-subtle)] opacity-75'
                        : 'border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 ${
                          isExhausted
                            ? 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                            : 'bg-[var(--brand-tint)] text-[var(--brand-primary)]'
                        }`}
                      >
                        <FileText className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[var(--ink-primary)] text-base truncate">
                          {ass.title}
                        </h3>
                        <p className="text-xs font-medium uppercase text-[var(--brand-primary)] mt-0.5">
                          {ass.assignment_type}
                        </p>
                      </div>
                    </div>

                    <div className="bg-[var(--bg-canvas)] p-3.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] space-y-1.5">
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
                        <Calendar className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                        <span>
                          Hạn chót:{' '}
                          <strong className={ass.due_date ? 'text-[var(--status-danger)]' : 'text-[var(--ink-primary)]'}>
                            {ass.due_date
                              ? new Date(ass.due_date).toLocaleDateString('vi-VN')
                              : 'Không có'}
                          </strong>
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <RotateCw className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                        <span>
                          Lượt làm:{' '}
                          <strong className={isExhausted ? 'text-[var(--status-danger)]' : 'text-[var(--brand-primary)]'}>
                            {ass.student_attempts || 0} / {ass.max_attempts || 'Vô hạn'}
                          </strong>
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        !isExhausted && router.push(`/assignments/${ass.assignment_id}`)
                      }
                      disabled={isExhausted}
                      className={`w-full min-h-[44px] py-2.5 text-sm font-medium rounded-[var(--radius-md)] transition-colors ${
                        isExhausted
                          ? 'bg-[var(--bg-subtle)] text-[var(--ink-muted)] cursor-not-allowed'
                          : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white'
                      }`}
                    >
                      {isExhausted ? 'Đã hết lượt làm bài' : 'Làm bài'}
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
            <div className="text-center text-sm text-[var(--ink-muted)] py-10">
              Đang tải học liệu...
            </div>
          ) : materials.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-10 text-center border border-dashed border-[var(--border-strong)]">
              <FolderOpen className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Chưa có tài liệu nào được đăng.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {materials.map((doc) => (
                <div
                  key={doc.document_id}
                  className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-4 sm:p-5 border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-sm)] flex items-center justify-center text-xs font-mono font-semibold uppercase shrink-0">
                      {doc.doc_type === 'video' ? (
                        <Video className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        doc.file_ext || <FileText className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-medium text-[var(--ink-primary)] text-sm sm:text-base truncate">
                        {doc.title}
                      </h4>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">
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
                          className="w-9 h-9 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                        >
                          <Eye className="w-4 h-4" strokeWidth={1.75} />
                        </a>
                        <a
                          href={`${doc.storage_url}?download=1`}
                          aria-label={`Tải ${doc.title}`}
                          className="w-9 h-9 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                        >
                          <Download className="w-4 h-4" strokeWidth={1.75} />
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
