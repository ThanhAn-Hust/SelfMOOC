'use client';

import { useState, useRef } from 'react';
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
      toast('⚠️ Vui lòng chọn file!', 'error');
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border-2 border-blue-100 lg:sticky lg:top-8">
            <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>☁️</span> Tải tài liệu lên
            </h2>
            <form onSubmit={handleUploadDoc} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  File đính kèm *
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full h-32 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${
                    selectedFile
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:bg-gray-50'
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
                      <span className="text-3xl block mb-1">📄</span>
                      <p className="text-sm font-bold text-blue-600 truncate max-w-[200px]">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  ) : (
                    <div className="text-center text-gray-500">
                      <span className="text-3xl block mb-1">📥</span>
                      <p className="text-sm font-bold">Bấm để chọn file</p>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  Tên tài liệu *
                </label>
                <input
                  name="title"
                  required
                  placeholder="VD: Đề cương Ôn tập"
                  className="w-full px-4 py-3 border-2 rounded-xl focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  Loại tài liệu
                </label>
                <select
                  name="doc_type"
                  className="w-full px-4 py-3 border-2 rounded-xl focus:border-blue-500 outline-none bg-white"
                >
                  <option value="lecture">📖 Bài giảng (Lecture)</option>
                  <option value="exercise">✍️ Bài tập (Exercise)</option>
                  <option value="video">🎥 Video</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isUploading}
                className="w-full min-h-[44px] py-3 bg-blue-500 text-white font-bold rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                {isUploading ? '⏳ ĐANG TẢI LÊN...' : 'LƯU TÀI LIỆU'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="text-center py-10 font-bold text-gray-400">Đang lấy dữ liệu...</div>
          ) : documents.length === 0 ? (
            <div className="bg-gray-50 rounded-3xl p-10 text-center border-2 border-dashed border-gray-300">
              <p className="font-bold text-gray-500">Chưa có tài liệu nào.</p>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {documents.map((doc) => (
                <div
                  key={doc.document_id}
                  className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-gray-100 flex items-center justify-between gap-3 hover:border-blue-300 transition-colors group"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center text-lg sm:text-xl font-bold uppercase shrink-0">
                      {doc.doc_type === 'video' ? '🎥' : doc.file_ext || '📄'}
                    </div>
                    <h4 className="font-bold text-gray-800 text-base sm:text-lg truncate">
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
                          className="w-10 h-10 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all shadow-xs"
                        >
                          👁️
                        </a>
                        <a
                          href={`${doc.storage_url}?download=1`}
                          aria-label={`Tải ${doc.title}`}
                          className="w-10 h-10 bg-green-50 text-green-500 rounded-full flex items-center justify-center hover:bg-green-500 hover:text-white transition-all shadow-xs"
                        >
                          ⬇️
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDocId(doc.document_id)}
                      aria-label={`Xóa ${doc.title}`}
                      className="w-10 h-10 bg-red-50 text-red-500 rounded-full flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-xs"
                    >
                      🗑️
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
