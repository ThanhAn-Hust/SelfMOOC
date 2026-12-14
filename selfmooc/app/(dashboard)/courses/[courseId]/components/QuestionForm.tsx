'use client';

import Image from 'next/image';
import { useState, useRef } from 'react';
import { Check, ImagePlus, Plus, X } from 'lucide-react';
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
      toast('Trắc nghiệm phải có ít nhất 2 đáp án.', 'error');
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
      toast('Vui lòng nhập nội dung đề bài.', 'error');
      return;
    }

    if (qType === 'multiple_choice' && !mcOptions.some((opt) => opt.is_correct)) {
      toast('Vui lòng chọn ít nhất một đáp án đúng cho câu hỏi trắc nghiệm.', 'error');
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
    <div className="bg-[var(--bg-surface)] p-5 sm:p-6 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] lg:sticky lg:top-8">
      <h2 className="text-base font-semibold text-[var(--ink-primary)] mb-4">
        Thêm câu hỏi
      </h2>
      <form onSubmit={handleCreateQuestion} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
            Loại câu hỏi
          </label>
          <select
            value={qType}
            onChange={(e) => setQType(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none bg-[var(--bg-surface)] text-sm font-medium text-[var(--ink-primary)]"
          >
            <option value="multiple_choice">Trắc nghiệm</option>
            <option value="true_false">Đúng / Sai</option>
            <option value="essay">Tự luận</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
            Ảnh minh họa (nếu có)
          </label>
          <div
            onClick={() => qImageInputRef.current?.click()}
            className={`w-full h-24 border border-dashed rounded-[var(--radius-md)] flex flex-col items-center justify-center cursor-pointer transition-colors ${
              imagePreviewUrl
                ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)]/40'
                : 'border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]'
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
                  className="h-full w-auto rounded-[var(--radius-sm)] object-contain"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuestionImage(null);
                    setImagePreviewUrl(null);
                  }}
                  aria-label="Xóa ảnh"
                  className="absolute -top-2 -right-2 bg-[var(--status-danger)] text-white w-6 h-6 rounded-full flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <div className="text-center text-[var(--ink-muted)]">
                <ImagePlus className="w-5 h-5 mx-auto mb-1" strokeWidth={1.75} />
                <p className="text-xs font-medium">Bấm để thêm ảnh</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
            Đề bài *
          </label>
          <textarea
            value={qText}
            onChange={(e) => setQText(e.target.value)}
            required
            rows={4}
            placeholder="Nhập câu hỏi của bạn..."
            className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none resize-none"
          />
        </div>

        {qType === 'multiple_choice' && (
          <div className="space-y-3 p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
            <div className="flex justify-between items-center gap-2">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">Các đáp án</label>
              <button
                type="button"
                onClick={handleAddOption}
                className="text-xs font-medium text-[var(--brand-primary)] bg-[var(--brand-tint)] px-2.5 py-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Thêm đáp án</span>
              </button>
            </div>

            {mcOptions.map((opt, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-2 p-2 border rounded-[var(--radius-sm)] transition-colors ${
                  opt.is_correct
                    ? 'border-[var(--status-success)] bg-emerald-50/70'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={opt.is_correct}
                  onChange={() => handleToggleCorrectOption(idx)}
                  className="w-4 h-4 accent-[var(--brand-primary)] cursor-pointer rounded shrink-0"
                />
                <span className="font-medium text-[var(--ink-muted)] text-sm w-5 shrink-0">
                  {opt.label}.
                </span>
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => handleUpdateOption(idx, e.target.value)}
                  placeholder={`Đáp án ${opt.label}...`}
                  className="flex-1 min-w-0 bg-transparent outline-none text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => handleRemoveOption(idx)}
                  className="text-[var(--ink-muted)] hover:text-[var(--status-danger)] p-1 transition-colors shrink-0"
                  title="Xóa đáp án này"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            ))}
          </div>
        )}

        {qType === 'true_false' && (
          <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
            <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-3">
              Đáp án đúng là gì?
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTfAnswer(true)}
                className={`min-h-[42px] py-2 font-medium rounded-[var(--radius-sm)] border transition-colors text-sm inline-flex items-center justify-center gap-1.5 ${
                  tfAnswer
                    ? 'bg-emerald-50 border-[var(--status-success)] text-[var(--status-success)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Check className="w-4 h-4" strokeWidth={1.75} />
                <span>Đúng</span>
              </button>
              <button
                type="button"
                onClick={() => setTfAnswer(false)}
                className={`min-h-[42px] py-2 font-medium rounded-[var(--radius-sm)] border transition-colors text-sm inline-flex items-center justify-center gap-1.5 ${
                  !tfAnswer
                    ? 'bg-rose-50 border-[var(--status-danger)] text-[var(--status-danger)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
                <span>Sai</span>
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
              Chương học *
            </label>
            <div className="flex items-center border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus-within:border-[var(--brand-primary)] overflow-hidden bg-[var(--bg-surface)]">
              <span className="px-3 py-2.5 bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium border-r border-[var(--border-subtle)] text-sm">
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
                className="w-full px-3 py-2.5 outline-none text-sm font-medium text-[var(--ink-primary)] bg-transparent tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-secondary)] mb-1.5">
              Độ khó
            </label>
            <select
              value={qDifficulty}
              onChange={(e) => setQDifficulty(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2.5 text-sm border border-[var(--border-subtle)] rounded-[var(--radius-md)] focus:border-[var(--brand-primary)] outline-none bg-[var(--bg-surface)]"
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
          className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-50"
        >
          {isUploading ? 'Đang lưu...' : 'Lưu câu hỏi'}
        </button>
      </form>
    </div>
  );
}
