'use client';

import { useEffect, useState, useCallback } from 'react';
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
    <div className="space-y-8">
      <div className="bg-white rounded-3xl border-2 border-gray-100 overflow-hidden shadow-sm">
        <div className="p-4 sm:p-6 border-b-2 border-gray-100 bg-gray-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-800 flex items-center gap-2">
              <span>📅</span> Chốt Điểm Danh Hôm Nay
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 font-medium">
              Ngày: {new Date().toLocaleDateString('vi-VN')} • Tích vào những bạn đi học
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 w-full md:w-auto justify-between md:justify-end">
            <div className="flex gap-3 text-xs sm:text-sm font-bold">
              <span className="flex items-center gap-1.5 text-sky-600">
                <span className="w-4 h-4 rounded bg-sky-100 border border-sky-300 flex items-center justify-center text-xs">
                  ✓
                </span>
                Có mặt
              </span>
              <span className="flex items-center gap-1.5 text-rose-500">
                <span className="w-4 h-4 rounded bg-rose-50 border border-rose-300" />
                Vắng mặt
              </span>
            </div>
            <button
              type="button"
              onClick={handleSaveSubmit}
              disabled={isSaving || attendanceList.length === 0}
              className="min-h-[42px] px-5 py-2.5 bg-emerald-500 text-white font-bold text-sm rounded-xl hover:bg-emerald-400 transition-colors shadow-[0_3px_0_rgb(5,150,105)] disabled:opacity-50"
            >
              {isSaving ? '⏳ ĐANG LƯU...' : '💾 LƯU ĐIỂM DANH'}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-16 text-sky-500 font-bold animate-pulse">
            Đang chuẩn bị danh sách...
          </div>
        ) : attendanceList.length === 0 ? (
          <div className="text-center py-16 text-gray-400 font-bold">
            Lớp chưa có học sinh để điểm danh.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="bg-white text-gray-500 text-xs sm:text-sm border-b-2 border-gray-100">
                  <th className="p-3 sm:p-4 font-black text-center w-14 uppercase tracking-wider">
                    STT
                  </th>
                  <th className="p-3 sm:p-4 font-black uppercase tracking-wider">Họ và tên</th>
                  <th className="p-3 sm:p-4 font-black uppercase tracking-wider">MSSV</th>
                  <th className="p-3 sm:p-4 font-black text-center uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="p-3 sm:p-4 font-black text-center uppercase tracking-wider">
                    Số lần vắng
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {attendanceList.map((student, idx) => (
                  <tr key={student.student_id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-3 sm:p-4 text-center text-gray-400 font-bold">{idx + 1}</td>
                    <td className="p-3 sm:p-4 font-bold text-gray-800">{student.name}</td>
                    <td className="p-3 sm:p-4">
                      <span className="font-mono font-bold text-xs sm:text-sm text-purple-600 bg-purple-50 px-2.5 py-1 rounded-lg">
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
                        className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center mx-auto transition-all active:scale-90 font-bold ${
                          student.today_status === 'present'
                            ? 'bg-sky-50 border-sky-400 text-sky-600 shadow-xs'
                            : 'bg-gray-100 border-gray-200 text-transparent hover:border-rose-400 hover:bg-rose-50'
                        }`}
                      >
                        {student.today_status === 'present' && '✓'}
                      </button>
                    </td>
                    <td className="p-3 sm:p-4 text-center font-bold">
                      <span
                        className={`inline-block min-w-[2rem] px-2 py-1 rounded-md text-xs border ${
                          Number(student.total_absences) > 0
                            ? 'bg-rose-50 text-rose-600 border-rose-200'
                            : 'bg-gray-50 text-gray-400 border-gray-100'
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

      <div className="bg-white rounded-3xl border-2 border-gray-100 overflow-hidden shadow-sm">
        <div className="p-4 sm:p-6 border-b-2 border-gray-100 bg-gray-50">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800 flex items-center gap-2">
            <span>📜</span> Lịch Sử Điểm Danh Theo Ngày
          </h2>
        </div>

        {attendanceHistory.length === 0 ? (
          <div className="text-center py-10 text-gray-400 font-bold">
            Chưa có bản ghi lịch sử nào.
          </div>
        ) : (
          <div className="p-3 sm:p-4 space-y-3 max-h-[600px] overflow-y-auto custom-scrollbar">
            {attendanceHistory.map((group) => (
              <div
                key={group.date}
                className="border-2 border-gray-100 rounded-2xl overflow-hidden bg-white shadow-xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedDate(expandedDate === group.date ? null : group.date)
                  }
                  className="w-full p-4 sm:p-5 hover:bg-gray-50 flex justify-between items-center transition-colors text-left"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-xl">📅</span>
                    <span className="text-base sm:text-lg font-bold text-sky-600">
                      {group.date}
                    </span>
                    <span className="text-xs px-3 py-1 bg-gray-100 text-gray-600 font-bold rounded-full border border-gray-200">
                      {group.records.length} học sinh
                    </span>
                  </div>
                  <span
                    className={`text-gray-400 font-bold transition-transform duration-300 ${
                      expandedDate === group.date ? 'rotate-180' : ''
                    }`}
                  >
                    ▼
                  </span>
                </button>

                {expandedDate === group.date && (
                  <div className="bg-gray-50 border-t-2 border-gray-100 p-3 sm:p-4 overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left border-collapse">
                      <thead>
                        <tr className="text-gray-500 text-xs uppercase tracking-wider border-b-2 border-gray-200">
                          <th className="pb-3 font-black w-14 text-center">STT</th>
                          <th className="pb-3 font-black">Học sinh</th>
                          <th className="pb-3 font-black">MSSV</th>
                          <th className="pb-3 font-black text-center">Tình trạng</th>
                          <th className="pb-3 font-black text-right">Giờ chốt sổ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {group.records.map((hist, i) => (
                          <tr key={hist.attendance_id} className="hover:bg-white transition-colors">
                            <td className="py-3 text-center text-gray-400 font-bold">{i + 1}</td>
                            <td className="py-3 font-bold text-gray-800">{hist.name}</td>
                            <td className="py-3 text-sm font-mono font-bold text-purple-500">
                              {hist.student_code}
                            </td>
                            <td className="py-3 text-center">
                              {hist.status === 'present' ? (
                                <span className="px-3 py-1 text-xs font-bold bg-sky-50 text-sky-600 rounded-lg border border-sky-200">
                                  Có mặt
                                </span>
                              ) : (
                                <span className="px-3 py-1 text-xs font-bold bg-rose-50 text-rose-600 rounded-lg border border-rose-200">
                                  Vắng mặt
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-right text-xs font-mono font-bold text-gray-500">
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
