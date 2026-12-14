'use client';

import { useEffect, useState, useCallback } from 'react';
import { Calendar, Check, ChevronDown, History, Save } from 'lucide-react';
import {
  getClassAttendanceAction,
  getAttendanceHistoryAction,
  saveBulkAttendanceAction,
} from '@/modules/classes/controller/class.action';
import { useToast } from '@/app/components/ui/ToastProvider';

interface TodayAttendanceItem {
  student_id: number;
  name: string;
  student_code: string;
  today_status: string;
  total_absences: number | string;
}

interface AttendanceHistoryRow {
  attendance_id: number;
  name: string;
  student_code: string;
  status: string;
  recorded_at: string;
}

interface AttendanceHistoryGroup {
  date: string;
  records: AttendanceHistoryRow[];
}

export default function ClassAttendanceTab({ classId }: { classId: number }) {
  const { toast } = useToast();
  const [attendanceList, setAttendanceList] = useState<TodayAttendanceItem[]>([]);
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceHistoryGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const [todayRes, historyRes] = await Promise.all([
      getClassAttendanceAction(classId),
      getAttendanceHistoryAction(classId),
    ]);
    if (todayRes.success) setAttendanceList(todayRes.data as TodayAttendanceItem[]);
    if (historyRes.success) {
      setAttendanceHistory(historyRes.data as unknown as AttendanceHistoryGroup[]);
    }
    setIsLoading(false);
  }, [classId]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getClassAttendanceAction(classId),
      getAttendanceHistoryAction(classId),
    ]).then(([todayRes, historyRes]) => {
      if (cancelled) return;
      if (todayRes.success) setAttendanceList(todayRes.data as TodayAttendanceItem[]);
      if (historyRes.success) {
        setAttendanceHistory(historyRes.data as unknown as AttendanceHistoryGroup[]);
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [classId]);

  const handleToggleLocalAttendance = (studentId: number, currentStatus: string) => {
    setAttendanceList((prev) =>
      prev.map((item) =>
        item.student_id === studentId
          ? {
              ...item,
              today_status: currentStatus === 'present' ? 'absent' : 'present',
              total_absences:
                currentStatus === 'present'
                  ? Number(item.total_absences) + 1
                  : Number(item.total_absences) - 1,
            }
          : item
      )
    );
  };

  const handleSaveSubmit = async () => {
    setIsSaving(true);
    const recordsToSave = attendanceList.map((item) => ({
      student_id: item.student_id,
      status: item.today_status,
    }));
    const res = await saveBulkAttendanceAction(classId, recordsToSave);
    toast(res.message, res.success ? 'success' : 'error');
    if (res.success) await loadData();
    setIsSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink-primary)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
              <span>Chốt điểm danh hôm nay</span>
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Ngày: {new Date().toLocaleDateString('vi-VN')} • Đánh dấu học sinh có mặt
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end">
            <div className="flex gap-3 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-[var(--brand-primary)]">
                <span className="w-4 h-4 rounded bg-[var(--brand-tint)] border border-[var(--brand-primary)]/30 flex items-center justify-center">
                  <Check className="w-3 h-3" strokeWidth={2} />
                </span>
                Có mặt
              </span>
              <span className="flex items-center gap-1.5 text-[var(--status-danger)]">
                <span className="w-4 h-4 rounded bg-rose-50 border border-rose-300" />
                Vắng mặt
              </span>
            </div>
            <button
              type="button"
              onClick={handleSaveSubmit}
              disabled={isSaving || attendanceList.length === 0}
              className="min-h-[40px] px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-medium text-sm rounded-[var(--radius-md)] transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" strokeWidth={1.75} />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu điểm danh'}</span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-sm text-[var(--ink-muted)]">
            Đang chuẩn bị danh sách...
          </div>
        ) : attendanceList.length === 0 ? (
          <div className="text-center py-12 text-sm text-[var(--ink-muted)]">
            Lớp chưa có học sinh để điểm danh.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-canvas)] text-[var(--ink-secondary)] text-xs border-b border-[var(--border-subtle)]">
                  <th className="p-3 sm:p-4 font-medium text-center w-14 uppercase tracking-wider">
                    STT
                  </th>
                  <th className="p-3 sm:p-4 font-medium uppercase tracking-wider">Họ và tên</th>
                  <th className="p-3 sm:p-4 font-medium uppercase tracking-wider">MSSV</th>
                  <th className="p-3 sm:p-4 font-medium text-center uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="p-3 sm:p-4 font-medium text-center uppercase tracking-wider">
                    Số lần vắng
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {attendanceList.map((student, idx) => (
                  <tr key={student.student_id} className="hover:bg-[var(--bg-canvas)]/60 transition-colors">
                    <td className="p-3 sm:p-4 text-center text-sm text-[var(--ink-muted)] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="p-3 sm:p-4 font-medium text-sm text-[var(--ink-primary)]">
                      {student.name}
                    </td>
                    <td className="p-3 sm:p-4">
                      <span className="font-mono text-xs text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2.5 py-1 rounded-[var(--radius-sm)]">
                        {student.student_code}
                      </span>
                    </td>
                    <td className="p-3 sm:p-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleLocalAttendance(student.student_id, student.today_status)
                        }
                        aria-label={`Đổi trạng thái điểm danh của ${student.name}`}
                        className={`w-9 h-9 rounded-[var(--radius-sm)] border flex items-center justify-center mx-auto transition-colors ${
                          student.today_status === 'present'
                            ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-strong)] text-transparent hover:border-[var(--status-danger)] hover:bg-rose-50'
                        }`}
                      >
                        {student.today_status === 'present' && (
                          <Check className="w-4 h-4" strokeWidth={2} />
                        )}
                      </button>
                    </td>
                    <td className="p-3 sm:p-4 text-center text-sm font-medium tabular-nums">
                      <span
                        className={`inline-block min-w-[2rem] px-2 py-0.5 rounded-[var(--radius-sm)] text-xs border ${
                          Number(student.total_absences) > 0
                            ? 'bg-rose-50 text-[var(--status-danger)] border-rose-200'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {student.total_absences}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50">
          <h2 className="text-base font-semibold text-[var(--ink-primary)] flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
            <span>Lịch sử điểm danh theo ngày</span>
          </h2>
        </div>

        {attendanceHistory.length === 0 ? (
          <div className="text-center py-10 text-sm text-[var(--ink-muted)]">
            Chưa có bản ghi lịch sử nào.
          </div>
        ) : (
          <div className="p-3 sm:p-4 space-y-2.5 max-h-[600px] overflow-y-auto custom-scrollbar">
            {attendanceHistory.map((group) => (
              <div
                key={group.date}
                className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] overflow-hidden bg-[var(--bg-surface)]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedDate(expandedDate === group.date ? null : group.date)
                  }
                  className="w-full p-4 hover:bg-[var(--bg-canvas)]/70 flex justify-between items-center transition-colors text-left"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <Calendar className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
                    <span className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                      {group.date}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium rounded-full border border-[var(--border-subtle)]">
                      {group.records.length} học sinh
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--ink-muted)] transition-transform duration-200 ${
                      expandedDate === group.date ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.75}
                  />
                </button>

                {expandedDate === group.date && (
                  <div className="bg-[var(--bg-canvas)]/60 border-t border-[var(--border-subtle)] p-3 sm:p-4 overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left border-collapse">
                      <thead>
                        <tr className="text-[var(--ink-secondary)] text-xs uppercase tracking-wider border-b border-[var(--border-subtle)]">
                          <th className="pb-2.5 font-medium w-14 text-center">STT</th>
                          <th className="pb-2.5 font-medium">Học sinh</th>
                          <th className="pb-2.5 font-medium">MSSV</th>
                          <th className="pb-2.5 font-medium text-center">Tình trạng</th>
                          <th className="pb-2.5 font-medium text-right">Giờ chốt sổ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {group.records.map((hist, i) => (
                          <tr key={hist.attendance_id} className="hover:bg-[var(--bg-surface)] transition-colors">
                            <td className="py-2.5 text-center text-sm text-[var(--ink-muted)] tabular-nums">
                              {i + 1}
                            </td>
                            <td className="py-2.5 font-medium text-sm text-[var(--ink-primary)]">
                              {hist.name}
                            </td>
                            <td className="py-2.5 text-xs font-mono text-[var(--brand-primary)]">
                              {hist.student_code}
                            </td>
                            <td className="py-2.5 text-center">
                              {hist.status === 'present' ? (
                                <span className="px-2.5 py-0.5 text-xs font-medium bg-[var(--brand-tint)] text-[var(--brand-primary)] rounded-[var(--radius-sm)]">
                                  Có mặt
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 text-xs font-medium bg-rose-50 text-[var(--status-danger)] rounded-[var(--radius-sm)] border border-rose-200">
                                  Vắng mặt
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 text-right text-xs font-mono text-[var(--ink-muted)] tabular-nums">
                              {new Intl.DateTimeFormat('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              }).format(new Date(hist.recorded_at))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
