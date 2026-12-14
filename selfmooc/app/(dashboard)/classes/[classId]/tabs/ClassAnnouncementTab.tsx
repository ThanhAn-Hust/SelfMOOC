'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Bell, Clock, Inbox, Pencil, Pin, Send, Trash2 } from 'lucide-react';
import { createAnnouncementAction, getAnnouncementsAction, deleteAnnouncementAction, updateAnnouncementAction } from '@/modules/announcements/controller/announcement.action';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { AnnouncementDTO } from '@/lib/types';

export default function ClassAnnouncementTab({ classId }: { classId: number }) {
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<AnnouncementDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    const res = await getAnnouncementsAction(classId);
    if (res.success) setAnnouncements(res.data as AnnouncementDTO[]);
    setIsLoading(false);
  }, [classId]);

  useEffect(() => {
    let cancelled = false;
    getAnnouncementsAction(classId).then((res) => {
      if (cancelled) return;
      if (res.success) setAnnouncements(res.data as AnnouncementDTO[]);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [classId]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage('');
    
    const formData = new FormData(e.currentTarget);
    const payload = {
      title: formData.get('title') as string,
      body: formData.get('body') as string,
      is_pinned: formData.get('is_pinned') === 'on'
    };

    let result;
    if (editingId) {
      result = await updateAnnouncementAction(editingId, payload);
    } else {
      result = await createAnnouncementAction(classId, payload);
    }

    setMessage(result.message);
    
    if (result.success) {
      handleCancelEdit(); 
      loadAnnouncements();
    }
    
    setIsSubmitting(false);
  };

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric'
    }).format(new Date(dateString));
  };

  const handleDelete = async (id: string) => {
    const res = await deleteAnnouncementAction(id);
    if (res.success) {
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
      toast(res.message || 'Đã xóa thông báo', 'success');
    } else {
      toast(res.message || 'Lỗi khi xóa thông báo', 'error');
    }
  };

  const handleEditClick = (ann: AnnouncementDTO) => {
    setEditingId(ann._id); 
    
    if (formRef.current) {
      const titleInput = formRef.current.elements.namedItem('title') as HTMLInputElement | null;
      const bodyInput = formRef.current.elements.namedItem('body') as HTMLTextAreaElement | null;
      const isPinnedInput = formRef.current.elements.namedItem('is_pinned') as HTMLInputElement | null;
      if (titleInput) titleInput.value = ann.title || '';
      if (bodyInput) bodyInput.value = ann.body || '';
      if (isPinnedInput) isPinnedInput.checked = !!ann.is_pinned;
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' }); 
    setMessage('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    if (formRef.current) {
      formRef.current.reset();
    }
    setMessage('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] lg:sticky lg:top-8">
          <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-5 flex items-center gap-2">
            {editingId ? (
              <Pencil className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
            ) : (
              <Send className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
            )}
            <span>{editingId ? 'Sửa thông báo' : 'Gửi thông báo mới'}</span>
          </h2>

          <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                Tiêu đề
              </label>
              <input
                name="title"
                required
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] text-sm text-[var(--ink-primary)]"
                placeholder="Nhập tiêu đề..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                Nội dung
              </label>
              <textarea
                name="body"
                required
                rows={5}
                className="w-full px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:outline-none focus:border-[var(--brand-primary)] text-sm text-[var(--ink-primary)] resize-none"
                placeholder="Nội dung thông báo..."
              />
            </div>
            <label
              htmlFor="is_pinned"
              className="flex items-center gap-2.5 p-3 bg-[var(--brand-accent-tint)]/60 rounded-[var(--radius-md)] border border-[var(--brand-accent)]/20 cursor-pointer"
            >
              <input
                type="checkbox"
                name="is_pinned"
                id="is_pinned"
                className="w-4 h-4 accent-[var(--brand-primary)] rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-[var(--brand-accent)] select-none">
                Đánh dấu quan trọng
              </span>
            </label>

            {message && (
              <div className="p-3 bg-[var(--brand-tint)] rounded-[var(--radius-md)] text-sm font-medium text-center text-[var(--brand-primary)]">
                {message}
              </div>
            )}

            <div className="flex gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-1/3 min-h-[44px] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-sm font-medium rounded-[var(--radius-md)] hover:bg-[var(--border-subtle)] transition-colors"
                >
                  Hủy
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 min-h-[44px] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
              >
                {isSubmitting
                  ? 'Đang xử lý...'
                  : editingId
                    ? 'Lưu thay đổi'
                    : 'Gửi cho lớp'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4">
        {isLoading ? (
          <div className="text-center py-10 text-sm text-[var(--ink-muted)]">
            Đang tải thông báo...
          </div>
        ) : announcements.length === 0 ? (
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
            <Inbox className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              Lớp chưa có thông báo nào
            </h3>
          </div>
        ) : (
          announcements.map((ann) => (
            <div
              key={ann._id}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] transition-colors"
            >
              <div className="flex gap-4">
                <div className="w-10 h-10 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-sm)] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                      {ann.title}
                    </h3>
                    {ann.is_pinned && (
                      <span className="inline-flex items-center gap-1 bg-[var(--brand-accent-tint)] text-[var(--brand-accent)] font-medium px-2 py-0.5 rounded-[var(--radius-sm)] text-xs shrink-0">
                        <Pin className="w-3 h-3" strokeWidth={1.75} />
                        <span>Quan trọng</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mb-3 mt-1 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>{ann.created_at ? formatDate(ann.created_at) : ''}</span>
                  </p>
                  <div className="text-[var(--ink-secondary)] bg-[var(--bg-canvas)] p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] whitespace-pre-wrap text-sm leading-relaxed">
                    {ann.body}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => handleEditClick(ann)}
                      className="px-3 py-1.5 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium rounded-[var(--radius-sm)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors text-xs inline-flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ann._id)}
                      className="px-3 py-1.5 bg-rose-50 text-[var(--status-danger)] font-medium rounded-[var(--radius-sm)] hover:bg-[var(--status-danger)] hover:text-white transition-colors text-xs inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}