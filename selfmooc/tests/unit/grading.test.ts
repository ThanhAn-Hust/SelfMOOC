import { describe, it, expect } from 'vitest';
import { autoGradeSubmission } from '@/modules/assignments/services/grading.service';

describe('autoGradeSubmission', () => {
  it('grades multiple_choice and true_false accurately on 10-point scale', () => {
    const result = autoGradeSubmission(
      [
        {
          question_id: 1,
          question_type: 'multiple_choice',
          points: 2,
          options: [{ is_correct: false }, { is_correct: true }],
        },
        {
          question_id: 2,
          question_type: 'true_false',
          points: 2,
          correct_answer: true,
        },
      ],
      { 1: 1, 2: false }
    );

    expect(result.totalScore).toBe(2);
    expect(result.maxScore).toBe(4);
    expect(result.grade).toBe(5);
    expect(result.correctCount).toBe(1);
    expect(result.needsManualGrading).toBe(false);
    expect(result.status).toBe('graded');
  });

  it('marks submission as submitted when essay questions exist', () => {
    const result = autoGradeSubmission(
      [{ question_id: 10, question_type: 'essay', points: 5 }],
      { 10: 'My essay answer' }
    );
    expect(result.needsManualGrading).toBe(true);
    expect(result.status).toBe('submitted');
    expect(result.grade).toBe(0);
  });

  it('handles missing answers and zero maxScore safely', () => {
    const empty = autoGradeSubmission([], {});
    expect(empty.totalScore).toBe(0);
    expect(empty.maxScore).toBe(0);
    expect(empty.grade).toBe(0);
    expect(empty.status).toBe('graded');
  });
});
