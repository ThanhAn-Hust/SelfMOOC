import React from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)]">
      <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] flex items-center justify-center mb-3">
        {icon ?? <Inbox className="w-5 h-5" strokeWidth={1.75} />}
      </div>
      <h3 className="text-[17px] font-semibold text-[var(--ink-primary)]">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--ink-muted)] mt-1 max-w-md">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
