-- Migration 002: Performance indexes for courses, enrollments, submissions, and attendance
CREATE INDEX IF NOT EXISTS idx_class_teacher ON class(teacher_id, is_active);
CREATE INDEX IF NOT EXISTS idx_enrollment_class ON enrollment(class_id, student_id);
CREATE INDEX IF NOT EXISTS idx_enrollment_student ON enrollment(student_id);
CREATE INDEX IF NOT EXISTS idx_assignment_class ON assignment(class_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submission_assignment_student ON submission(assignment_id, student_id);
CREATE INDEX IF NOT EXISTS idx_submission_status ON submission(status, submitted_at ASC);
CREATE INDEX IF NOT EXISTS idx_attendance_class_date ON attendance(class_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_parent_student_parent ON parent_student(parent_id);
