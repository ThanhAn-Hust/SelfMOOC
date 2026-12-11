export interface CourseDTO {
  course_id: number;
  teacher_id?: number;
  name: string;
  code: string;
  description?: string | null;
  theme_color?: string | null;
  thumbnail_url?: string | null;
  is_published: boolean;
  created_at?: string;
}

export interface ClassDTO {
  class_id: number;
  course_id: number;
  course_name?: string;
  teacher_id: number;
  name: string;
  academic_year: string;
  semester: number;
  max_students: number;
  student_count?: number;
  theme_color?: string | null;
  thumbnail_url?: string | null;
  created_at?: string;
}

export interface DocumentDTO {
  document_id: number;
  course_id: number;
  title: string;
  description?: string | null;
  doc_type: 'lecture' | 'exercise' | 'reference' | 'video' | 'other' | string;
  chapter?: string | null;
  file_ext?: string | null;
  file_size_kb?: number | null;
  storage_url: string;
  created_at?: string;
}

export interface QuestionOptionDTO {
  label: string;
  text: string;
  is_correct?: boolean;
}

export interface QuestionMediaDTO {
  type: string;
  url: string;
  file_id?: string;
}

export interface QuestionContentDTO {
  _id: string;
  text: string;
  question_type?: string;
  options?: QuestionOptionDTO[];
  correct_answer?: boolean;
  sample_answer?: string;
  media?: QuestionMediaDTO[];
}

export interface QuestionDTO {
  question_id: number;
  course_id?: number;
  chapter?: string;
  question_type: 'multiple_choice' | 'true_false' | 'essay' | string;
  difficulty?: 'easy' | 'medium' | 'hard' | string;
  points?: number;
  mongo_id?: string;
  content: QuestionContentDTO;
}

export interface AssignmentDTO {
  assignment_id: number;
  class_id: number;
  title: string;
  description?: string | null;
  assignment_type: 'quiz' | 'homework' | 'exam' | string;
  due_date?: string | null;
  time_limit_min?: number | null;
  max_attempts?: number | null;
  student_attempts?: number;
  question_count?: number;
  created_at?: string;
}

export interface SubmissionDTO {
  submission_id: number;
  assignment_id?: number;
  student_id?: number;
  student_name?: string;
  student_code?: string;
  assignment_title?: string;
  title?: string;
  assignment_type?: string;
  status: 'submitted' | 'graded' | string;
  grade: number | null;
  score: number | null;
  max_score: number | null;
  submitted_at: string;
}

export interface SubmissionAnswerDTO {
  pg_question_id: number;
  question_type: string;
  selected_index?: number;
  bool_answer?: boolean;
  text_answer?: string;
  is_correct: boolean;
  points_earned: number;
  points_max: number;
  auto_graded?: boolean;
  teacher_comment?: string;
}

export interface NotificationDTO {
  _id: string;
  recipient_id: number;
  recipient_type: string;
  type: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at?: string;
}

export interface ChatMessageDTO {
  _id?: string;
  conversation_id?: string;
  conversationId?: string;
  sender_id: number;
  sender_role?: 'teacher' | 'parent' | string;
  content: string;
  created_at: string;
}

export interface ScheduleItemDTO {
  schedule_id: number;
  class_id: number;
  class_name?: string;
  course_name?: string;
  teacher_name?: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string;
}

export interface AnnouncementDTO {
  _id: string;
  class_id: number;
  teacher_id: number;
  title: string;
  body: string;
  is_pinned?: boolean;
  created_at: string | null;
  updated_at?: string | null;
}

export interface AttendanceRecordDTO {
  student_id: number;
  student_code: string;
  name: string;
  status: 'present' | 'absent' | 'late' | 'excused' | string;
  session_date?: string;
}

export interface AttendanceHistoryGroupDTO {
  date: string;
  records: AttendanceRecordDTO[];
}

export interface StudentGradeDTO {
  assignment_id: number;
  title: string;
  assignment_type: string;
  grade: number | null;
  score: number | null;
  max_score: number | null;
  status: string;
  submitted_at?: string | null;
}

export interface ChildLearningDTO {
  student_id: number;
  student_name: string;
  student_avatar: string | null;
  courses: Array<{
    class_id: number;
    class_name: string;
    course_id: number;
    course_name: string;
    thumbnail_url: string | null;
    theme_color: string | null;
    overall_grade: number | null;
    enrollment_status: string;
  }>;
}
