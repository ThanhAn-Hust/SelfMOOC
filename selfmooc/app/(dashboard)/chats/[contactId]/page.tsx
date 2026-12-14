'use client';

import Link from 'next/link';
import { useState, useEffect, useRef, use } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Send, User } from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { sendMessageAction, getChatDetailsAction } from '@/modules/chats/controller/chat.action';
import { isOwnMessage } from '@/modules/chats/utils/chat.util';
import type { ChatMessageDTO } from '@/lib/types';
import { useUser } from '../user-provider';
import { useToast } from '@/app/components/ui/ToastProvider';

interface ChatParams {
  contactId: string;
}

export default function DetailChatPage({ params }: { params: Promise<ChatParams> }) {
  const user = useUser();
  const { toast } = useToast();
  const unwrappedParams = use(params);
  const contactId = unwrappedParams.contactId;
  const searchParams = useSearchParams();
  const studentIdParam = Number(searchParams.get('studentId'));
  const studentId = Number.isInteger(studentIdParam) && studentIdParam > 0 ? studentIdParam : 0;

  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [input, setInput] = useState('');
  const [currentConvId, setCurrentConvId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!user || !studentId) return;
    let cancelled = false;

    async function initChat() {
      const tId = user?.role === 'teacher' ? user.id : Number(contactId);
      const pId = user?.role === 'parent' ? user.id : Number(contactId);

      const res = await getChatDetailsAction(tId, pId, studentId);
      if (cancelled) return;

      if (res.success) {
        setCurrentConvId(res.convId ?? null);
        setMessages((res.history ?? []) as unknown as ChatMessageDTO[]);
      } else if (res.error) {
        toast(res.error, 'error');
      }
    }

    initChat();
    return () => {
      cancelled = true;
    };
  }, [contactId, studentId, user, toast]);

  useEffect(() => {
    if (!currentConvId) return;
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
    const socket = io(socketUrl, { withCredentials: true });
    socketRef.current = socket;

    socket.emit('join_conversation', currentConvId);
    socket.on('receive_message', (data: ChatMessageDTO) => {
      setMessages((prev) => {
        if (data._id && prev.some((m) => m._id === data._id)) return prev;
        return [...prev, data];
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentConvId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !currentConvId || !user || !studentId || sending) return;

    const text = input.trim();
    setSending(true);

    const tId = user.role === 'teacher' ? user.id : Number(contactId);
    const pId = user.role === 'parent' ? user.id : Number(contactId);

    try {
      const res = await sendMessageAction({
        tId,
        pId,
        sId: studentId,
        content: text,
      });

      if (!res.success || !res.message) {
        toast(res.error || 'Không thể gửi tin nhắn', 'error');
        return;
      }

      const savedMsg: ChatMessageDTO = {
        ...res.message,
        conversationId: currentConvId,
      };

      if (socketRef.current?.connected) {
        socketRef.current.emit('send_message', savedMsg);
      } else {
        setMessages((prev) => [...prev, savedMsg]);
      }

      setInput('');
    } catch {
      toast('Gửi tin nhắn thất bại', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--bg-surface)] min-w-0">
      <div className="p-3.5 sm:p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-3">
        <Link
          href="/chats"
          className="md:hidden min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-medium text-sm inline-flex items-center gap-1.5 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Danh sách</span>
        </Link>
        <div className="w-9 h-9 rounded-full bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
          <User className="w-4 h-4" strokeWidth={1.75} />
        </div>
        <h3 className="text-base font-semibold text-[var(--ink-primary)] truncate">
          Trao đổi trực tiếp
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[var(--bg-canvas)]/60 custom-scrollbar">
        {messages.map((m, index) => {
          const own = user ? isOwnMessage(m, user) : false;
          return (
            <div key={m._id || index} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[70%] px-4 py-2.5 rounded-[var(--radius-lg)] text-sm break-words ${
                  own
                    ? 'bg-[var(--brand-primary)] text-white rounded-tr-xs'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-subtle)] rounded-tl-xs'
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      <div className="p-3 sm:p-4 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)]">
        <div className="flex gap-2 bg-[var(--bg-canvas)] p-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] focus-within:border-[var(--brand-primary)] focus-within:bg-[var(--bg-surface)] transition-colors">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Nhập lời nhắn..."
            className="flex-1 min-w-0 bg-transparent px-3 py-2 outline-none text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !input.trim()}
            className="min-h-[40px] px-4 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-medium text-sm rounded-[var(--radius-sm)] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 shrink-0"
          >
            <span>Gửi</span>
            <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}
