import type { SQLiteDatabase } from 'expo-sqlite';
import type { ClassStudent, Exam, Grade, SchoolClass, Student } from '../models';

export interface Backup { version: 1; exported_at: string; classes: SchoolClass[]; students: Student[]; class_student: ClassStudent[]; exams: Exam[]; grades: Grade[] }
const tables = ['classes','students','class_student','exams','grades'] as const;
export async function makeBackup(db: SQLiteDatabase): Promise<Backup> {
  const result = {} as Record<string, unknown>;
  // Une lecture transactionnelle garantit un instantané cohérent.
  await db.withTransactionAsync(async () => { for (const table of tables) result[table] = await db.getAllAsync(`SELECT * FROM ${table}`); });
  return { version: 1, exported_at: new Date().toISOString(), ...result } as Backup;
}
const isId = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const optionalText = (v: unknown) => v === null || typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const validDate = (v: unknown): v is string => { if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; const d = new Date(v + 'T00:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === v; }; 
export function validateBackup(value: unknown): Backup {
  if (!value || typeof value !== 'object') throw new Error('Le fichier ne contient pas une sauvegarde valide.');
  const b = value as Backup;
  if (b.version !== 1 || typeof b.exported_at !== 'string' || !Number.isFinite(Date.parse(b.exported_at)) || tables.some(t => !Array.isArray(b[t]))) throw new Error('Format ou version de sauvegarde non reconnu.');
  const unique = (ids: number[]) => new Set(ids).size === ids.length;
  if (!b.classes.every(c => c && isId(c.id) && text(c.nom) && text(c.annee_scolaire)) || !unique(b.classes.map(c=>c.id)) ||
      !b.students.every(s => s && isId(s.id) && text(s.prenom) && text(s.nom) && optionalText(s.matricule)) || !unique(b.students.map(s=>s.id)) ||
      !b.exams.every(e => e && isId(e.id) && isId(e.class_id) && text(e.titre) && validDate(e.date) && num(e.note_max) && e.note_max > 0 && num(e.coefficient) && e.coefficient > 0) || !unique(b.exams.map(e=>e.id)) ||
      !b.grades.every(g => g && isId(g.id) && isId(g.exam_id) && isId(g.student_id) && (g.note === null || (num(g.note) && g.note >= 0)) && optionalText(g.commentaire)) || !unique(b.grades.map(g=>g.id)) ||
      !b.class_student.every(cs => cs && isId(cs.class_id) && isId(cs.student_id))) throw new Error('Certaines données de la sauvegarde sont invalides.');
  const classes = new Set(b.classes.map(c=>c.id)), students = new Set(b.students.map(s=>s.id));
  const exams = new Map(b.exams.map(e=>[e.id,e]));
  const memberships = b.class_student.map(cs=>`${cs.class_id}:${cs.student_id}`);
  if (new Set(memberships).size !== memberships.length || b.class_student.some(cs=>!classes.has(cs.class_id)||!students.has(cs.student_id)) || b.exams.some(e=>!classes.has(e.class_id))) throw new Error('Relations de classes ou d’élèves invalides.');
  const gradeKeys = b.grades.map(g=>`${g.exam_id}:${g.student_id}`);
  if (new Set(gradeKeys).size !== gradeKeys.length || b.grades.some(g=>{ const e=exams.get(g.exam_id); return !e || !students.has(g.student_id) || !memberships.includes(`${e.class_id}:${g.student_id}`) || (g.note !== null && g.note > e.note_max); })) throw new Error('Relations ou notes invalides.');
  return b;
}
export async function restoreBackup(db: SQLiteDatabase, b: Backup): Promise<void> {
  validateBackup(b);
  await db.withExclusiveTransactionAsync(async tx => {
    // Cette transaction ouvre une connexion distincte.
    await tx.execAsync('PRAGMA defer_foreign_keys = ON');
    for (const table of [...tables].reverse()) await tx.execAsync(`DELETE FROM ${table}`);
    for (const c of b.classes) await tx.runAsync('INSERT INTO classes VALUES (?,?,?)',c.id,c.nom,c.annee_scolaire);
    for (const s of b.students) await tx.runAsync('INSERT INTO students VALUES (?,?,?,?)',s.id,s.prenom,s.nom,s.matricule);
    for (const cs of b.class_student) await tx.runAsync('INSERT INTO class_student VALUES (?,?)',cs.class_id,cs.student_id);
    for (const e of b.exams) await tx.runAsync('INSERT INTO exams VALUES (?,?,?,?,?,?)',e.id,e.class_id,e.titre,e.date,e.note_max,e.coefficient);
    for (const g of b.grades) await tx.runAsync('INSERT INTO grades VALUES (?,?,?,?,?)',g.id,g.exam_id,g.student_id,g.note,g.commentaire);
  });
}
