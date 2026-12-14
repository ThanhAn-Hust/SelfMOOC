'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { GraduationCap, User, Users } from 'lucide-react';
import type { ChatContact } from '@/modules/chats/services/chat.service';

export function ChatShell({
  isTeacher,
  chatList,
  children,
}: {
  isTeacher: boolean;
  chatList: ChatContact[];
  children: React.ReactNode;
}) {
  const params = useParams<{ contactId?: string }>();
  const hasActiveContact = Boolean(params?.contactId);

  return (
    <div className="relative z-10 h-[calc(100dvh-7rem)] flex flex-col md:flex-row gap-4 md:gap-5">
      <div
        className={`${
          hasActiveContact ? 'hidden md:flex' : 'flex'
        } w-full md:w-72 lg:w-80 shrink-0 flex-col bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden h-full`}
      >
        <div className="p-4 sm:p-5 bg-[var(--bg-subtle)]/60 border-b border-[var(--border-subtle)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)] flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--brand-primary)]" strokeWidth={1.75} />
            <span>{isTeacher ? 'Phụ huynh' : 'Giáo viên'}</span>
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
          {chatList.length === 0 ? (
            <p className="text-center text-sm text-[var(--ink-muted)] py-8">
              Chưa có liên hệ nào
            </p>
          ) : (
            chatList.map((contact) => {
              const isSelected = String(contact.contact_id) === params?.contactId;
              return (
                <Link
                  key={`${contact.contact_id}-${contact.student_id}`}
                  href={`/chats/${contact.contact_id}?studentId=${contact.student_id}`}
                  className="block"
                >
                  <div
                    className={`group flex items-center gap-3 p-3 rounded-[var(--radius-md)] border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brand-tint)] border-[var(--brand-primary)]/30'
                        : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/60 border-transparent hover:border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[var(--bg-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                      {isTeacher ? (
                        <User className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </div>
                    <div className="overflow-hidden min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {isTeacher ? `PH. ${contact.contact_name}` : contact.contact_name}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)] truncate">
                        {contact.sub_info}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      <div
        className={`${
          hasActiveContact ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col bg-[var(--bg-surface)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] overflow-hidden h-full min-w-0`}
      >
        {children}
      </div>
    </div>
  );
}
