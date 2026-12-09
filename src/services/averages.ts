import type { Exam, Grade } from '../models';

/** Moyenne sur 20, en ignorant les examens sans note. */
export function average(exams: Exam[], grades: Grade[], studentId: number): number | null {
  let total = 0, weights = 0;
  for (const exam of exams) {
    const grade = grades.find(g => g.exam_id === exam.id && g.student_id === studentId);
    if (grade?.note == null) continue;
    total += (grade.note / exam.note_max) * 20 * exam.coefficient;
    weights += exam.coefficient;
  }
  return weights ? total / weights : null;
}
export const displayAverage = (value: number | null) => value === null ? '—' : value.toFixed(2).replace('.', ',') + ' / 20';
