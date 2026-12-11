'use client';

import { ShieldCheck } from 'lucide-react';

export function ExamRulesView({
  title,
  onStart,
}: {
  title: string;
  onStart: () => void;
}) {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[var(--bg-surface)] rounded-[var(--radius-lg)] p-6 sm:p-8 border border-[var(--border-subtle)] text-center space-y-5">
        <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h1 className="text-[22px] font-semibold text-[var(--ink-primary)]">{title}</h1>
        <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
          Bài thi áp dụng chế độ giám sát nghiêm ngặt: không chuyển tab, không mở DevTools, không
          sao chép đề bài. Vi phạm 3 lần sẽ tự động hủy bài thi 0 điểm.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="w-full min-h-[44px] py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-sm font-semibold rounded-[var(--radius-md)] transition-colors duration-150 ease-out"
        >
          Bắt đầu làm bài
        </button>
      </div>
    </div>
  );
}
