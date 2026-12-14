'use client';

import { useEffect, useState, useCallback } from 'react';
import { Calendar, Inbox, MapPin, Pencil, X } from 'lucide-react';
import { addClassScheduleAction, getClassScheduleAction, deleteClassScheduleAction, updateClassScheduleAction } from '@/modules/classes/controller/schedule.action';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { ScheduleItemDTO } from '@/lib/types';

export default function ClassScheduleTab({ classId }: { classId: number }) {
  const { toast } = useToast();
  const [schedules, setSchedules] = useState<ScheduleItemDTO[]>([]);
  const [isSubmittingSchedule, setIsSubmittingSchedule] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItemDTO | null>(null);

  const loadSchedule = useCallback(async () => {
    const res = await getClassScheduleAction(classId);
    if (res.success) setSchedules(res.data as ScheduleItemDTO[]);
  }, [classId]);

  useEffect(() => {
    let cancelled = false;
    getClassScheduleAction(classId).then((res) => {
      if (!cancelled && res.success) setSchedules(res.data as ScheduleItemDTO[]);
    });
    return () => {
      cancelled = true;
    };
  }, [classId]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingSchedule(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = editingSchedule
      ? await updateClassScheduleAction(editingSchedule.schedule_id, fd)
      : await addClassScheduleAction(classId, fd);

    toast(res.message, res.success ? 'success' : 'error');
    if (res.success) {
      await loadSchedule();
      setEditingSchedule(null);
      form.reset();
    }
    setIsSubmittingSchedule(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-5 sm:p-6 border border-[var(--border-subtle)] lg:sticky lg:top-8">
          <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-5 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>{editingSchedule ? 'Sửa lịch học' : 'Xếp lịch học'}</span>
            </span>
            {editingSchedule && (
              <button
                type="button"
                onClick={() => setEditingSchedule(null)}
                className="text-xs bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] px-2.5 py-1 rounded-[var(--radius-sm)] text-[var(--ink-secondary)] font-medium transition-colors"
              >
                Hủy sửa
              </button>
            )}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                Thứ trong tuần
              </label>
              <select
                name="day_of_week"
                defaultValue={editingSchedule?.day_of_week || '1'}
                key={editingSchedule?.schedule_id || 'new_day'}
                required
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
              >
                <option value="1">Thứ 2</option>
                <option value="2">Thứ 3</option>
                <option value="3">Thứ 4</option>
                <option value="4">Thứ 5</option>
                <option value="5">Thứ 6</option>
                <option value="6">Thứ 7</option>
                <option value="7">Chủ nhật</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  Giờ bắt đầu
                </label>
                <input
                  type="time"
                  name="start_time"
                  defaultValue={editingSchedule?.start_time}
                  key={editingSchedule?.schedule_id || 'new_start'}
                  required
                  className="w-full min-h-[44px] px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                  Giờ kết thúc
                </label>
                <input
                  type="time"
                  name="end_time"
                  defaultValue={editingSchedule?.end_time}
                  key={editingSchedule?.schedule_id || 'new_end'}
                  required
                  className="w-full min-h-[44px] px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
                Phòng học (tùy chọn)
              </label>
              <input
                type="text"
                name="room"
                defaultValue={editingSchedule?.room}
                key={editingSchedule?.schedule_id || 'new_room'}
                placeholder="VD: Phòng 101..."
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingSchedule}
              className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
            >
              {isSubmittingSchedule
                ? 'Đang lưu...'
                : editingSchedule
                  ? 'Lưu thay đổi'
                  : 'Thêm vào lịch'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4">
        <div className="bg-[var(--bg-surface)] p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
          <span className="text-[var(--ink-secondary)] text-sm">
            Tổng số buổi học / tuần:{' '}
            <strong className="text-[var(--brand-primary)] tabular-nums">{schedules.length}</strong>
          </span>
        </div>

        {schedules.length === 0 ? (
          <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-12 text-center border border-dashed border-[var(--border-strong)]">
            <Inbox className="w-8 h-8 mx-auto mb-3 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <p className="text-sm text-[var(--ink-muted)]">Lớp này chưa có thời khóa biểu.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedules.map((sch) => {
              const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
              const formatTimeSafely = (timeStr: string | null | undefined) => {
                if (!timeStr) return '--:--';
                if (typeof timeStr === 'string') return timeStr.substring(0, 5);
                return String(timeStr);
              };

              return (
                <div
                  key={sch.schedule_id}
                  className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-4 sm:p-5 border border-[var(--border-subtle)] flex items-center justify-between gap-3 hover:border-[var(--brand-primary)] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-md)] flex flex-col items-center justify-center font-semibold shrink-0">
                      <span className="text-[10px] uppercase">
                        {days[sch.day_of_week - 1]?.split(' ')[0]}
                      </span>
                      <span className="text-base leading-none">
                        {days[sch.day_of_week - 1]?.split(' ')[1] || 'CN'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[var(--ink-primary)] text-base tabular-nums">
                        {formatTimeSafely(sch.start_time)} - {formatTimeSafely(sch.end_time)}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                        <span>Phòng: {sch.room || 'Chưa xếp phòng'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingSchedule(sch)}
                      className="w-8 h-8 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                      title="Sửa"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await deleteClassScheduleAction(sch.schedule_id);
                        toast(res.message, res.success ? 'success' : 'error');
                        if (res.success) await loadSchedule();
                      }}
                      className="w-8 h-8 bg-rose-50 text-[var(--status-danger)] rounded-[var(--radius-sm)] flex items-center justify-center hover:bg-[var(--status-danger)] hover:text-white transition-colors"
                      title="Xóa buổi học"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}