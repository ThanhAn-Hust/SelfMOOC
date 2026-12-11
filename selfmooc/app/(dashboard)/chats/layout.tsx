import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import {
  getTeacherChatListService,
  getParentChatListService,
} from '@/modules/chats/services/chat.service';
import { UserProvider } from './user-provider';
import { ChatShell } from './components/ChatShell';

export default async function MessagingLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  if (user.role === 'student') {
    redirect('/');
  }

  const isTeacher = user.role === 'teacher';
  const chatList = isTeacher
    ? await getTeacherChatListService(user.id)
    : await getParentChatListService(user.id);

  return (
    <UserProvider user={user}>
      <ChatShell isTeacher={isTeacher} chatList={chatList}>
        {children}
      </ChatShell>
    </UserProvider>
  );
}
