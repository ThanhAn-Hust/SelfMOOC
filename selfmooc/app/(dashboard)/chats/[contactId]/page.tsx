'use client';

import Link from 'next/link';
import { useState, useEffect, useRef, use } from 'react';
import { useSearchParams } from 'next/navigation';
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
    <div className="flex flex-col h-full bg-white min-w-0">
      <div className="p-3 sm:p-5 border-b-2 border-emerald-50 bg-white/90 flex items-center gap-3">
        <Link
          href="/chats"
          className="md:hidden min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center shrink-0"
        >
          ⬅ Danh sách
        </Link>
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center text-lg sm:text-xl shadow-md shrink-0">
          👤
        </div>
        <h3 className="text-base sm:text-lg font-black text-gray-800 truncate">
          Trao đổi trực tiếp
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3 bg-slate-50/50 custom-scrollbar">
        {messages.map((m, index) => {
          const own = user ? isOwnMessage(m, user) : false;
          return (
            <div key={m._id || index} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[70%] p-3 sm:p-4 rounded-3xl shadow-xs text-sm font-bold break-words ${
                  own
                    ? 'bg-emerald-500 text-white rounded-tr-none'
                    : 'bg-white text-gray-700 border-2 border-emerald-50 rounded-tl-none'
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      <div className="p-3 sm:p-5 bg-white border-t-4 border-emerald-50">
        <div className="flex gap-2 sm:gap-3 bg-gray-50 p-1.5 sm:p-2 rounded-2xl border-2 focus-within:border-emerald-400 focus-within:bg-white transition-all shadow-inner">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Nhập lời nhắn..."
            className="flex-1 min-w-0 bg-transparent px-3 py-2 outline-none font-bold text-sm"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !input.trim()}
            className="min-h-[40px] px-4 sm:px-6 py-2 bg-emerald-500 text-white font-black text-sm rounded-xl shadow-[0_3px_0_rgb(5,150,105)] active:scale-95 disabled:opacity-50 transition-all shrink-0"
          >
            GỬI 🚀
          </button>
        </div>
      </div>
    </div>
  );
}
