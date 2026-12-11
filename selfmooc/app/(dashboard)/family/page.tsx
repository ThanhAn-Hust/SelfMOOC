'use client';

import Image from 'next/image';
import { useEffect, useState, useCallback } from 'react';
import { linkChildAction } from '@/modules/family/controller/family.action';
import {
  getMyChildrenLearningAction,
  getStudentClassGradesAction,
} from '@/modules/courses/controller/course.action';
import ClassScheduleBadge from '@/app/components/ClassScheduleBadge';
import { Modal } from '@/app/components/ui/Modal';
import { useToast } from '@/app/components/ui/ToastProvider';
import type { ChildLearningDTO, StudentGradeDTO } from '@/lib/types';

type ChildCourse = ChildLearningDTO['courses'][number];

export default function FamilyPage() {
  const { toast } = useToast();
  const [childrenData, setChildrenData] = useState<ChildLearningDTO[]>([]);
  const [activeStudentId, setActiveStudentId] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isLinking, setIsLinking] = useState(false);

  const [selectedCourse, setSelectedCourse] = useState<ChildCourse | null>(null);
  const [courseGrades, setCourseGrades] = useState<StudentGradeDTO[]>([]);
  const [isLoadingGrades, setIsLoadingGrades] = useState(false);

  const loadFamilyData = useCallback(async () => {
    setIsLoading(true);
    const res = await getMyChildrenLearningAction();
    if (res.success) {
      const data = res.data as ChildLearningDTO[];
      setChildrenData(data);
      if (data.length > 0) {
        setActiveStudentId((prev) => prev ?? data[0].student_id);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getMyChildrenLearningAction().then((res) => {
      if (cancelled) return;
      if (res.success) {
        const data = res.data as ChildLearningDTO[];
        setChildrenData(data);
        if (data.length > 0) {
          setActiveStudentId((prev) => prev ?? data[0].student_id);
        }
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLinkChild = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLinking(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const result = await linkChildAction(formData);

    toast(result.message, result.success ? 'success' : 'error');
    if (result.success) {
      form.reset();
      await loadFamilyData();
    }
    setIsLinking(false);
  };

  const handleViewGrades = async (course: ChildCourse, studentId: number) => {
    setSelectedCourse(course);
    setIsLoadingGrades(true);
    const res = await getStudentClassGradesAction(studentId, course.class_id);
    if (res.success) {
      setCourseGrades(res.data as StudentGradeDTO[]);
    }
    setIsLoadingGrades(false);
  };

  const getAverage = (types: string[]) => {
    const validGrades = courseGrades.filter(
      (g) => types.includes(g.assignment_type) && g.grade !== null
    );
    if (validGrades.length === 0) return '-';
    const sum = validGrades.reduce((acc, curr) => acc + Number(curr.grade), 0);
    return (sum / validGrades.length).toFixed(1);
  };

  const activeChild = childrenData.find((c) => c.student_id === activeStudentId);

  return (
    <div className="max-w-6xl mx-auto pb-10">
      <div className="flex items-center gap-3 mb-6 sm:mb-8">
        <span className="text-4xl sm:text-5xl">🏡</span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-600">
          Gia Đình Của Tôi
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 mb-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl shadow-xs p-5 sm:p-6 border-2 border-emerald-100">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>➕</span> Thêm thành viên
            </h2>
            <form onSubmit={handleLinkChild} className="space-y-4">
              <input
                name="student_code"
                required
                placeholder="Mã học sinh (VD: HS123)"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:border-emerald-500 font-mono uppercase text-sm outline-none"
              />
              <select
                name="relationship"
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:border-emerald-500 bg-white text-sm outline-none"
              >
                <option value="mother">👩 Mẹ</option>
                <option value="father">👨 Bố</option>
                <option value="guardian">🛡️ Giám hộ</option>
              </select>
              <button
                type="submit"
                disabled={isLinking}
                className="w-full min-h-[44px] py-3 text-white font-bold rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 shadow-[0_3px_0_rgb(5,150,105)] active:translate-y-[1px]"
              >
                {isLinking ? '⏳ TÌM BÉ...' : 'KẾT NỐI'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2 flex gap-4 overflow-x-auto pb-2 custom-scrollbar items-center">
          {isLoading ? (
            <div className="text-gray-400 font-bold animate-pulse">
              ⏳ Đang tải dữ liệu gia đình...
            </div>
          ) : childrenData.length === 0 ? (
            <div className="bg-gray-50 rounded-3xl p-8 w-full text-center border-2 border-dashed border-gray-300">
              <span className="text-4xl mb-2 block">👶</span>
              <p className="text-gray-500 font-medium">
                Nhà mình chưa có bé nào! Nhập mã để kết nối nhé.
              </p>
            </div>
          ) : (
            childrenData.map((child) => {
              const isActive = activeStudentId === child.student_id;
              return (
                <button
                  type="button"
                  key={child.student_id}
                  onClick={() => setActiveStudentId(child.student_id)}
                  className={`min-w-[200px] text-left cursor-pointer rounded-3xl p-4 transition-all border-2 flex items-center gap-4 shrink-0 ${
                    isActive
                      ? 'bg-emerald-50 border-emerald-400 shadow-md'
                      : 'bg-white border-gray-100 hover:border-emerald-200'
                  }`}
                >
                  <div
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-2xl sm:text-3xl shadow-inner border-4 overflow-hidden shrink-0 ${
                      isActive ? 'border-emerald-200 bg-white' : 'border-gray-50 bg-gray-100'
                    }`}
                  >
                    {child.student_avatar ? (
                      <Image
                        src={child.student_avatar}
                        width={56}
                        height={56}
                        unoptimized
                        className="w-full h-full object-cover rounded-full"
                        alt={child.student_name}
                      />
                    ) : (
                      '🐶'
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3
                      className={`font-bold truncate ${
                        isActive ? 'text-emerald-700' : 'text-gray-700'
                      }`}
                    >
                      {child.student_name}
                    </h3>
                    <p className="text-xs text-gray-500 font-medium mt-1">
                      {child.courses.length} Khóa học
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {activeChild && (
        <div className="bg-white rounded-3xl shadow-xs border-2 border-sky-100 p-5 sm:p-8 relative overflow-hidden">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-2xl sm:text-3xl">📊</span>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
              Tiến độ của <span className="text-blue-600">{activeChild.student_name}</span>
            </h2>
          </div>

          {activeChild.courses.length === 0 ? (
            <div className="text-center py-10">
              <span className="text-5xl opacity-50 block mb-4">💤</span>
              <p className="text-gray-500 font-medium text-lg">
                Bé chưa đăng ký học lớp nào cả.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {activeChild.courses.map((course) => (
                <button
                  type="button"
                  key={`${course.class_id}-${course.course_id}`}
                  onClick={() => handleViewGrades(course, activeChild.student_id)}
                  className="text-left bg-gray-50 cursor-pointer rounded-2xl p-4 sm:p-5 border-2 border-gray-100 flex items-center gap-4 hover:border-blue-300 hover:bg-blue-50 transition-all group shadow-xs"
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl shadow-xs bg-blue-100 shrink-0">
                    {course.thumbnail_url || '📘'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-800 text-base sm:text-lg leading-tight group-hover:text-blue-600 truncate">
                      {course.course_name}
                    </h3>
                    <p className="text-sm text-gray-500 font-medium mt-1 truncate">
                      Lớp: {course.class_name}
                    </p>
                    <div className="mt-1">
                      <ClassScheduleBadge classId={course.class_id} />
                    </div>
                    <div className="mt-2 text-xs font-bold text-blue-600 bg-blue-500/10 w-fit px-2 py-1 rounded">
                      Bấm để xem bảng điểm ➡️
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(selectedCourse)}
        onClose={() => setSelectedCourse(null)}
        title={selectedCourse ? `Bảng điểm — ${selectedCourse.course_name}` : 'Bảng điểm'}
        maxWidth="xl"
      >
        {isLoadingGrades ? (
          <div className="py-12 text-center font-bold text-sky-500 animate-pulse">
            ⏳ Đang lấy dữ liệu từ trường học...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
              <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl text-center">
                <p className="text-xs font-bold text-emerald-600 uppercase mb-1">TB Bài tập VN</p>
                <p className="text-2xl sm:text-3xl font-black text-emerald-500">
                  {getAverage(['homework', 'practice'])}
                </p>
              </div>
              <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl text-center">
                <p className="text-xs font-bold text-amber-600 uppercase mb-1">TB Quiz (15p)</p>
                <p className="text-2xl sm:text-3xl font-black text-amber-500">
                  {getAverage(['quiz'])}
                </p>
              </div>
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl text-center">
                <p className="text-xs font-bold text-rose-600 uppercase mb-1">Giữa / Cuối Kỳ</p>
                <p className="text-2xl sm:text-3xl font-black text-rose-500">
                  {getAverage(['midterm', 'final'])}
                </p>
              </div>
            </div>

            <h4 className="font-bold text-gray-800 mb-3 border-b pb-2">Lịch sử làm bài</h4>
            {courseGrades.length === 0 ? (
              <div className="text-center py-8 text-gray-400 font-medium">
                Bé chưa có bài tập nào trong môn này.
              </div>
            ) : (
              <div className="space-y-3">
                {courseGrades.map((grade, idx) => (
                  <div
                    key={grade.assignment_id ?? idx}
                    className="flex items-center justify-between gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-gray-800 truncate">{grade.title}</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-600 uppercase">
                          {grade.assignment_type}
                        </span>
                        {grade.grade === null && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-600">
                            Chưa chấm/Chưa nộp
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-xl sm:text-2xl font-black ${
                          grade.grade !== null
                            ? Number(grade.grade) >= 8
                              ? 'text-emerald-500'
                              : Number(grade.grade) >= 5
                                ? 'text-amber-500'
                                : 'text-rose-500'
                            : 'text-gray-300'
                        }`}
                      >
                        {grade.grade !== null ? Number(grade.grade).toFixed(2) : '-'}
                      </span>
                      {grade.grade !== null && (
                        <span className="text-xs sm:text-sm font-bold text-gray-400">/10</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
