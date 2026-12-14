import { MessageSquare } from 'lucide-react';

export default function MessagesDefaultPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
      <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center mb-4">
        <MessageSquare className="w-6 h-6" strokeWidth={1.75} />
      </div>

      <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
        Kết nối Nhà trường &amp; Gia đình
      </h2>
      <p className="text-sm text-[var(--ink-muted)] mt-2 max-w-sm leading-relaxed">
        Chọn một người liên hệ ở danh sách bên trái để trao đổi về tình hình học tập của học sinh.
      </p>
    </div>
  );
}