'use client';

import Image from 'next/image';
import { useState, useRef } from 'react';
import { createQuestionAction } from '@/modules/courses/controller/question.action';
import { useToast } from '@/app/components/ui/ToastProvider';

const LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function QuestionForm({
  courseId,
  onCreated,
}: {
  courseId: number;
  onCreated: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [qType, setQType] = useState('multiple_choice');
  const [qText, setQText] = useState('');
  const [qChapter, setQChapter] = useState('1');
  const [qDifficulty, setQDifficulty] = useState(2);
  const [questionImage, setQuestionImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const qImageInputRef = useRef<HTMLInputElement>(null);

  const [mcOptions, setMcOptions] = useState([
    { label: 'A', text: '', is_correct: true },
    { label: 'B', text: '', is_correct: false },
    { label: 'C', text: '', is_correct: false },
    { label: 'D', text: '', is_correct: false },
  ]);
  const [tfAnswer, setTfAnswer] = useState(true);

  const handleUpdateOption = (index: number, text: string) => {
    setMcOptions((prev) => prev.map((opt, i) => (i === index ? { ...opt, text } : opt)));
  };

  const handleToggleCorrectOption = (index: number) => {
    setMcOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, is_correct: !opt.is_correct } : opt))
    );
  };

  const handleAddOption = () => {
    const nextLabel = LABELS[mcOptions.length] || '?';
    setMcOptions((prev) => [...prev, { label: nextLabel, text: '', is_correct: false }]);
  };

  const handleRemoveOption = (index: number) => {
    if (mcOptions.length <= 2) {
      toast('⚠️ Trắc nghiệm phải có ít nhất 2 đáp án!', 'error');
      return;
    }
    setMcOptions((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((opt, i) => ({
          ...opt,
          label: LABELS[i] || '?',
        }))
    );
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim()) {
      toast('⚠️ Vui lòng nhập nội dung đề bài!', 'error');
      return;
    }

    if (qType === 'multiple_choice' && !mcOptions.some((opt) => opt.is_correct)) {
      toast('⚠️ Bạn chưa chọn đáp án đúng nào cho câu hỏi trắc nghiệm!', 'error');
      return;
    }

    setIsUploading(true);

    const payload = {
      question_type: qType,
      text: qText,
      chapter: qChapter,
      difficulty: qDifficulty,
      options: qType === 'multiple_choice' ? mcOptions : [],
      correct_answer: qType === 'true_false' ? tfAnswer : null,
      sample_answer: qType === 'essay' ? 'Giáo viên tự chấm' : null,
    };

    const formData = new FormData();
    formData.append('course_id', courseId.toString());
    formData.append('payload', JSON.stringify(payload));
    if (questionImage) {
      formData.append('image', questionImage);
    }

    const res = await createQuestionAction(formData);
    toast(res.message, res.success ? 'success' : 'error');
    if (res.success) {
      setQText('');
      setMcOptions([
        { label: 'A', text: '', is_correct: true },
        { label: 'B', text: '', is_correct: false },
        { label: 'C', text: '', is_correct: false },
        { label: 'D', text: '', is_correct: false },
      ]);
      setQuestionImage(null);
      setImagePreviewUrl(null);
      await onCreated();
    }
    setIsUploading(false);
  };

  return (
    <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border-2 border-purple-100 lg:sticky lg:top-8">
      <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <span>📝</span> Thêm câu hỏi
      </h2>
      <form onSubmit={handleCreateQuestion} className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1">Loại câu hỏi</label>
          <select
            value={qType}
            onChange={(e) => setQType(e.target.value)}
            className="w-full px-4 py-3 border-2 rounded-xl focus:border-purple-500 outline-none bg-purple-50 font-bold text-purple-700"
          >
            <option value="multiple_choice">🔘 Trắc nghiệm</option>
            <option value="true_false">⚖️ Đúng / Sai</option>
            <option value="essay">✍️ Tự luận</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1">
            Ảnh minh họa (nếu có)
          </label>
          <div
            onClick={() => qImageInputRef.current?.click()}
            className={`w-full h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${
              imagePreviewUrl ? 'border-purple-300 bg-purple-50' : 'border-gray-300 hover:bg-gray-50'
            }`}
          >
            <input
              type="file"
              ref={qImageInputRef}
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  const file = e.target.files[0];
                  setQuestionImage(file);
                  setImagePreviewUrl(URL.createObjectURL(file));
                }
              }}
            />
            {imagePreviewUrl ? (
              <div className="relative h-full p-2">
                <Image
                  src={imagePreviewUrl}
                  alt="Preview"
                  width={120}
                  height={80}
                  unoptimized
                  className="h-full w-auto rounded-lg object-contain"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuestionImage(null);
                    setImagePreviewUrl(null);
                  }}
                  aria-label="Xóa ảnh"
                  className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full text-xs"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="text-center text-gray-400">
                <span className="text-2xl block">🖼️</span>
                <p className="text-xs font-medium">Bấm để thêm ảnh</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1">Đề bài *</label>
          <textarea
            value={qText}
            onChange={(e) => setQText(e.target.value)}
            required
            rows={4}
            placeholder="Nhập câu hỏi của bạn..."
            className="w-full px-4 py-3 border-2 rounded-xl focus:border-purple-500 outline-none resize-none"
          />
        </div>

        {qType === 'multiple_choice' && (
          <div className="space-y-3 p-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl">
            <div className="flex justify-between items-center gap-2">
              <label className="text-xs sm:text-sm font-bold text-gray-700">Các đáp án</label>
              <button
                type="button"
                onClick={handleAddOption}
                className="text-xs font-bold text-purple-600 bg-purple-100 px-3 py-1.5 rounded-lg hover:bg-purple-200 transition-colors"
              >
                ➕ Thêm đáp án
              </button>
            </div>

            {mcOptions.map((opt, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-2 p-2 border-2 rounded-xl transition-colors ${
                  opt.is_correct ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'
                }`}
              >
                <input
                  type="checkbox"
                  checked={opt.is_correct}
                  onChange={() => handleToggleCorrectOption(idx)}
                  className="w-5 h-5 accent-green-600 cursor-pointer rounded shrink-0"
                />
                <span className="font-bold text-gray-500 w-5 shrink-0">{opt.label}.</span>
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => handleUpdateOption(idx, e.target.value)}
                  placeholder={`Đáp án ${opt.label}...`}
                  className="flex-1 min-w-0 bg-transparent outline-none text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => handleRemoveOption(idx)}
                  className="text-gray-400 hover:text-red-500 px-2 font-bold transition-colors shrink-0"
                  title="Xóa đáp án này"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {qType === 'true_false' && (
          <div className="p-4 bg-gray-50 border-2 border-gray-100 rounded-2xl">
            <label className="block text-sm font-bold text-gray-700 mb-3">
              Đáp án đúng là gì?
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTfAnswer(true)}
                className={`min-h-[42px] py-2 font-bold rounded-xl border-2 transition-all text-sm ${
                  tfAnswer
                    ? 'bg-green-100 border-green-500 text-green-700'
                    : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50'
                }`}
              >
                ✅ Đúng
              </button>
              <button
                type="button"
                onClick={() => setTfAnswer(false)}
                className={`min-h-[42px] py-2 font-bold rounded-xl border-2 transition-all text-sm ${
                  !tfAnswer
                    ? 'bg-red-100 border-red-500 text-red-700'
                    : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50'
                }`}
              >
                ❌ Sai
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-gray-700 mb-1">Chương học *</label>
            <div className="flex items-center border-2 rounded-xl focus-within:border-purple-500 overflow-hidden bg-white">
              <span className="px-3 py-2.5 bg-gray-100 text-gray-600 font-bold border-r-2 text-sm">
                Chương
              </span>
              <input
                type="number"
                min="1"
                max="99"
                required
                value={qChapter}
                onChange={(e) => setQChapter(e.target.value)}
                placeholder="1"
                className="w-full px-3 py-2.5 outline-none font-bold text-purple-700 bg-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Độ khó</label>
            <select
              value={qDifficulty}
              onChange={(e) => setQDifficulty(Number(e.target.value))}
              className="w-full px-3 py-2.5 border-2 rounded-xl focus:border-purple-500 outline-none bg-white"
            >
              <option value={1}>Dễ</option>
              <option value={2}>Vừa</option>
              <option value={3}>Khó</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isUploading}
          className="w-full min-h-[44px] py-3 bg-purple-500 text-white font-bold rounded-xl hover:bg-purple-600 transition-colors disabled:opacity-50"
        >
          {isUploading ? '⏳ ĐANG LƯU...' : 'LƯU CÂU HỎI'}
        </button>
      </form>
    </div>
  );
}
