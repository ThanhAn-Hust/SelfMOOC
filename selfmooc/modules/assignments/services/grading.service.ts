export interface GradingQuestionInput {
  question_id: number;
  question_type: 'multiple_choice' | 'true_false' | 'essay' | string;
  points: number;
  options?: Array<{ is_correct?: boolean }>;
  correct_answer?: boolean;
}

export interface GradedAnswerRecord {
  pg_question_id: number;
  question_type: string;
  selected_index?: unknown;
  bool_answer?: unknown;
  text_answer?: unknown;
  is_correct: boolean;
  points_earned: number;
  points_max: number;
  auto_graded: boolean;
}

export interface AutoGradeOutput {
  totalScore: number;
  maxScore: number;
  grade: number;
  correctCount: number;
  totalQuestions: number;
  needsManualGrading: boolean;
  status: 'graded' | 'submitted';
  formattedAnswers: GradedAnswerRecord[];
}

export function autoGradeSubmission(
  questions: GradingQuestionInput[],
  studentAnswers: Record<number, unknown>
): AutoGradeOutput {
  let totalScore = 0;
  let maxScore = 0;
  let needsManualGrading = false;
  let correctCount = 0;
  const formattedAnswers: GradedAnswerRecord[] = [];

  for (const q of questions) {
    const studentAns = studentAnswers[q.question_id];
    const points = Number(q.points) || 0;
    maxScore += points;

    let isCorrect = false;
    let pointsEarned = 0;

    if (q.question_type === 'multiple_choice') {
      const correctIndex = Array.isArray(q.options)
        ? q.options.findIndex((opt) => Boolean(opt.is_correct))
        : -1;
      if (studentAns === correctIndex && correctIndex !== -1) {
        isCorrect = true;
        pointsEarned = points;
        correctCount++;
      }
      formattedAnswers.push({
        pg_question_id: q.question_id,
        question_type: 'multiple_choice',
        selected_index: studentAns,
        is_correct: isCorrect,
        points_earned: pointsEarned,
        points_max: points,
        auto_graded: true,
      });
    } else if (q.question_type === 'true_false') {
      if (studentAns === q.correct_answer) {
        isCorrect = true;
        pointsEarned = points;
        correctCount++;
      }
      formattedAnswers.push({
        pg_question_id: q.question_id,
        question_type: 'true_false',
        bool_answer: studentAns,
        is_correct: isCorrect,
        points_earned: pointsEarned,
        points_max: points,
        auto_graded: true,
      });
    } else if (q.question_type === 'essay') {
      needsManualGrading = true;
      formattedAnswers.push({
        pg_question_id: q.question_id,
        question_type: 'essay',
        text_answer: studentAns,
        is_correct: false,
        points_earned: 0,
        points_max: points,
        auto_graded: false,
      });
    }

    totalScore += pointsEarned;
  }

  const grade = maxScore > 0 ? (totalScore / maxScore) * 10 : 0;
  const status = needsManualGrading ? 'submitted' : 'graded';

  return {
    totalScore,
    maxScore,
    grade,
    correctCount,
    totalQuestions: questions.length,
    needsManualGrading,
    status,
    formattedAnswers,
  };
}
