import type { SQLiteDatabase } from 'expo-sqlite';
import type { SchoolClass, Student, Exam, Grade } from '../models';

export class SchoolRepository {
  constructor(private db: SQLiteDatabase) {}
  classes() { return this.db.getAllAsync<SchoolClass>('SELECT * FROM classes ORDER BY nom, annee_scolaire'); }
  students() { return this.db.getAllAsync<Student>('SELECT * FROM students ORDER BY nom, prenom'); }
  classStudents(id: number) { return this.db.getAllAsync<Student>('SELECT s.* FROM students s JOIN class_student cs ON cs.student_id=s.id WHERE cs.class_id=? ORDER BY s.nom,s.prenom', id); }
  exams(id: number) { return this.db.getAllAsync<Exam>('SELECT * FROM exams WHERE class_id=? ORDER BY date,id', id); }
  grades(id: number) { return this.db.getAllAsync<Grade>('SELECT g.* FROM grades g JOIN exams e ON e.id=g.exam_id WHERE e.class_id=?', id); }
  saveClass(nom: string, annee: string, id?: number) { return id ? this.db.runAsync('UPDATE classes SET nom=?,annee_scolaire=? WHERE id=?', nom, annee, id) : this.db.runAsync('INSERT INTO classes(nom,annee_scolaire) VALUES (?,?)', nom, annee); }
  deleteClass(id: number) { return this.db.runAsync('DELETE FROM classes WHERE id=?', id); }
  saveStudent(prenom: string, nom: string, matricule: string | null, id?: number) { return id ? this.db.runAsync('UPDATE students SET prenom=?,nom=?,matricule=? WHERE id=?', prenom, nom, matricule, id) : this.db.runAsync('INSERT INTO students(prenom,nom,matricule) VALUES (?,?,?)', prenom, nom, matricule); }
  deleteStudent(id: number) { return this.db.runAsync('DELETE FROM students WHERE id=?', id); }
  addStudent(classId: number, studentId: number) { return this.db.runAsync('INSERT OR IGNORE INTO class_student VALUES (?,?)', classId, studentId); }
  removeStudent(classId: number, studentId: number) { return this.db.runAsync('DELETE FROM class_student WHERE class_id=? AND student_id=?', classId, studentId); }
  addExam(classId: number, titre: string, date: string, max: number, coefficient: number) { return this.db.runAsync('INSERT INTO exams(class_id,titre,date,note_max,coefficient) VALUES (?,?,?,?,?)', classId,titre,date,max,coefficient); }
  deleteExam(id: number) { return this.db.runAsync('DELETE FROM exams WHERE id=?', id); }
  saveGrade(exam: Exam, student: number, note: number | null, commentaire: string | null) {
    if (note !== null && (!Number.isFinite(note) || note < 0 || note > exam.note_max)) throw new Error(`La note doit être comprise entre 0 et ${exam.note_max}.`);
    return this.db.runAsync('INSERT INTO grades(exam_id,student_id,note,commentaire) VALUES (?,?,?,?) ON CONFLICT(exam_id,student_id) DO UPDATE SET note=excluded.note, commentaire=excluded.commentaire', exam.id, student, note, commentaire);
  }
}
