import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import { SidebarProvider } from '../components/layout/SidebarContext';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh bg-[var(--bg-canvas)] relative">
        <Sidebar role={user.role} />

        <div className="flex-1 flex flex-col min-w-0">
          <Header user={user} />

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="max-w-full">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
