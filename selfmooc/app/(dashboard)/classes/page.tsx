import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import TeacherClassesPage from './TeacherClassesPage'; 
import StudentClassesPage from './StudentClassesPage'; 

export default async function ClassesPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  if (user.role === 'teacher') {
    return <TeacherClassesPage />; 
  }

  if (user.role === 'student') {
    return <StudentClassesPage />;
  }

  return <div>Không có quyền truy cập</div>;
}