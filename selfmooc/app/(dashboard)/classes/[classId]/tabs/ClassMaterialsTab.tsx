'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Download, Eye, FileText, FolderOpen, Plus, Video } from 'lucide-react';
import { getClassMaterialsAction } from '@/modules/classes/controller/class.action';
import type { DocumentDTO } from '@/lib/types';

export default function ClassMaterialsTab({ classId }: { classId: number }) {
  const [materials, setMaterials] = useState<DocumentDTO[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadMaterials() {
      const res = await getClassMaterialsAction(classId);
      if (!cancelled) {
        if (res.success) setMaterials(res.data as DocumentDTO[]);
        setIsLoadingMaterials(false);
      }
    }
    loadMaterials();
    return () => {
      cancelled = true;
    };
  }, [classId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-lg font-semibold text-[var(--ink-primary)] flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[var(--brand-primary)]" strokeWidth={1.75} />
          <span>Kho học liệu</span>
        </h2>
        <button
          type="button"
          className="min-h-[40px] px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Tải thêm tài liệu lớp</span>
        </button>
      </div>

      {isLoadingMaterials ? (
        <div className="text-center py-12 text-sm text-[var(--ink-muted)]">
          Đang tải kho học liệu...
        </div>
      ) : materials.length === 0 ? (
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
          <FolderOpen className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
          <h3 className="text-base font-semibold text-[var(--ink-primary)] mb-1">
            Chưa có tài liệu nào
          </h3>
          <p className="text-sm text-[var(--ink-muted)]">
            Khóa học gốc chưa có tài liệu. Hãy thêm tài liệu trong mục Quản lý môn học.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.map((doc) => (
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
                <div className="min-w-0">
                  <h4 className="font-medium text-[var(--ink-primary)] text-sm sm:text-base truncate">
                    {doc.title}
                  </h4>
                  <span className="inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                    {doc.course_id ? 'Của khóa học' : 'Của lớp này'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 shrink-0">
                {doc.storage_url && doc.storage_url !== '#' && (
                  <>
                    <a
                      href={doc.storage_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                      title="Xem tài liệu"
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.75} />
                    </a>
                    <a
                      href={`${doc.storage_url}?download=1`}
                      className="w-9 h-9 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                      title="Tải xuống"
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
  );
}