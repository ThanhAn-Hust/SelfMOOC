import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import TeacherClassDetailPage from './TeacherClassDetailPage';
import StudentClassDetailPage from './StudentClassDetailPage';

export default async function ClassDetailRouterPage({ params }: { params: Promise<{ classId: string }> }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  
  const resolvedParams = await params;
  const classId = parseInt(resolvedParams.classId, 10);

  if (user.role === 'teacher') {
    return <TeacherClassDetailPage params={params} />;
  }

  if (user.role === 'student') {
    return <StudentClassDetailPage classId={classId} />;
  }

  return <div>Không có quyền truy cập</div>;
}