'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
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
    <div className="relative z-10 h-[calc(100dvh-7rem)] flex flex-col md:flex-row gap-4 md:gap-6">
      <div
        className={`${
          hasActiveContact ? 'hidden md:flex' : 'flex'
        } w-full md:w-72 lg:w-80 shrink-0 flex-col bg-white rounded-3xl shadow-lg border-4 border-emerald-100 overflow-hidden h-full`}
      >
        <div className="p-4 sm:p-5 bg-emerald-50 border-b-2 border-emerald-100">
          <h2 className="text-lg sm:text-xl font-black text-emerald-800 flex items-center gap-2 uppercase">
            <span>{isTeacher ? '👨‍🏫' : '👨‍👩‍👧'}</span>
            {isTeacher ? 'Phụ Huynh' : 'Giảng Viên'}
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {chatList.length === 0 ? (
            <p className="text-center text-sm text-gray-400 font-semibold py-8">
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
                    className={`group flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer shadow-xs ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-gray-50 hover:bg-emerald-50 border-transparent hover:border-emerald-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-lg shadow-inner shrink-0">
                      {isTeacher ? '👤' : '🎓'}
                    </div>
                    <div className="overflow-hidden font-bold min-w-0">
                      <p className="truncate text-sm text-gray-800">
                        {isTeacher ? `PH. ${contact.contact_name}` : contact.contact_name}
                      </p>
                      <p className="text-[11px] text-emerald-600 uppercase truncate">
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
        } flex-1 flex-col bg-white rounded-3xl shadow-lg border-4 border-emerald-100 overflow-hidden h-full min-w-0`}
      >
        {children}
      </div>
    </div>
  );
}
