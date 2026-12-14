'use client';

import { useState, useRef } from 'react';
import { Download, Eye, FileText, Trash2, UploadCloud, Video } from 'lucide-react';
import {
  createCourseDocAction,
  deleteCourseDocAction,
} from '@/modules/courses/controller/document.action';
import { ConfirmDialog } from '@/app/components/ui/ConfirmDialog';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { DocumentDTO } from '@/lib/types';

export function CourseDocumentsTab({
  courseId,
  documents,
  isLoading,
  onReload,
  onRemoved,
}: {
  courseId: number;
  documents: DocumentDTO[];
  isLoading: boolean;
  onReload: () => Promise<void>;
  onRemoved: (docId: number) => void;
}) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [confirmDocId, setConfirmDocId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadDoc = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedFile) {
      toast('Vui lòng chọn file trước khi tải lên.', 'error');
      return;
    }
    setIsUploading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.append('course_id', courseId.toString());
    formData.append('file', selectedFile);

    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || 'unknown';
    const sizeKb = Math.round(selectedFile.size / 1024);
    formData.append('file_ext', ext);
    formData.append('file_size_kb', sizeKb.toString());

    const result = await createCourseDocAction(formData);
    toast(result.message, result.success ? 'success' : 'error');
    if (result.success) {
      form.reset();
      setSelectedFile(null);
      await onReload();
    }
    setIsUploading(false);
  };

  const handleConfirmDelete = async () => {
    if (confirmDocId === null) return;
    setIsDeleting(true);
    const res = await deleteCourseDocAction(confirmDocId, courseId);
    toast(res.message || (res.success ? 'Đã xóa tài liệu' : 'Lỗi xóa tài liệu'), res.success ? 'success' : 'error');
    if (res.success) {
      onRemoved(confirmDocId);
    }
    setIsDeleting(false);
    setConfirmDocId(null);
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-[var(--bg-surface)] p-5 sm:p-6 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] lg:sticky lg:top-8">
            <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-4 flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Tải tài liệu lên</span>
            </h2>
            <form onSubmit={handleUploadDoc} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  File đính kèm *
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full h-32 border border-dashed rounded-[var(--radius-md)] flex flex-col items-center justify-center cursor-pointer transition-colors ${
                    selectedFile
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/50'
                      : 'border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4"
                  />
                  {selectedFile ? (
                    <div className="text-center px-4">
                      <FileText className="w-6 h-6 mx-auto mb-1 text-[var(--brand-primary)]" strokeWidth={1.75} />
                      <p className="text-sm font-medium text-[var(--brand-primary)] truncate max-w-[200px]">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  ) : (
                    <div className="text-center text-[var(--ink-muted)]">
                      <UploadCloud className="w-6 h-6 mx-auto mb-1" strokeWidth={1.75} />
                      <p className="text-sm font-medium">Bấm để chọn file</p>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  Tên tài liệu *
                </label>
                <input
                  name="title"
                  required
                  placeholder="VD: Đề cương ôn tập"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  Loại tài liệu
                </label>
                <select
                  name="doc_type"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none bg-[var(--bg-surface)]"
                >
                  <option value="lecture">Bài giảng (Lecture)</option>
                  <option value="exercise">Bài tập (Exercise)</option>
                  <option value="video">Video</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isUploading}
                className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
              >
                {isUploading ? 'Đang tải lên...' : 'Lưu tài liệu'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="text-center py-10 text-sm text-[var(--ink-muted)]">Đang tải dữ liệu...</div>
          ) : documents.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-10 text-center border border-dashed border-[var(--border-strong)]">
              <p className="text-sm text-[var(--ink-muted)]">Chưa có tài liệu nào.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.document_id}
                  className="bg-[var(--bg-surface)] p-4 sm:p-5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 hover:border-[var(--brand-primary)] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-sm)] flex items-center justify-center text-xs font-mono font-semibold uppercase shrink-0">
                      {doc.doc_type === 'video' ? (
                        <Video className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        doc.file_ext || <FileText className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </div>
                    <h4 className="font-medium text-[var(--ink-primary)] text-sm sm:text-base truncate">
                      {doc.title}
                    </h4>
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
                    <button
                      type="button"
                      onClick={() => setConfirmDocId(doc.document_id)}
                      aria-label={`Xóa ${doc.title}`}
                      className="w-9 h-9 bg-rose-50 text-[var(--status-danger)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--status-danger)] hover:text-white transition-colors"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDocId !== null}
        title="Xóa tài liệu"
        description="Bạn có chắc chắn muốn xóa tài liệu này? Hành động này không thể hoàn tác."
        confirmLabel="Xóa tài liệu"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDocId(null)}
      />
    </>
  );
}
