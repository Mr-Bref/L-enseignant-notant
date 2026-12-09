import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as XLSX from 'xlsx';
import type { Exam, Grade, SchoolClass, Student } from '../models';
import { average, displayAverage } from './averages';

async function share(uri: string, mimeType: string) {
  if (!await Sharing.isAvailableAsync()) throw new Error('Le partage de fichiers n’est pas disponible sur cet appareil.');
  await Sharing.shareAsync(uri, { mimeType });
}
export async function shareText(name: string, content: string, mime: string, base64 = false) {
  if (!FileSystem.cacheDirectory) throw new Error('Dossier temporaire indisponible.');
  const uri = FileSystem.cacheDirectory + name;
  await FileSystem.writeAsStringAsync(uri, content, base64 ? { encoding: FileSystem.EncodingType.Base64 } : undefined);
  await share(uri, mime);
}
const safeCell = (value: string) => /^[\s]*[=+\-@\t\r]/.test(value) ? "'" + value : value;
const csvCell = (value: string | number) => `"${String(typeof value === 'string' ? safeCell(value) : value).replace(/"/g, '""')}"`;
function table(students: Student[], exams: Exam[], grades: Grade[]): (string | number)[][] {
  return [['Nom', 'Prénom', 'Matricule', ...exams.map(e=>`${e.titre} / ${e.note_max} (coef. ${e.coefficient})`), 'Moyenne / 20'], ...students.map(s=>[s.nom,s.prenom,s.matricule ?? '',...exams.map(e=>grades.find(g=>g.exam_id===e.id && g.student_id===s.id)?.note ?? ''), average(exams,grades,s.id) ?? ''])];
}
export async function exportCsv(students: Student[], exams: Exam[], grades: Grade[]) {
  await shareText('notes.csv', '\ufeff' + table(students,exams,grades).map(row=>row.map(csvCell).join(';')).join('\r\n'), 'text/csv');
}
export async function exportExcel(students: Student[], exams: Exam[], grades: Grade[]) {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(table(students,exams,grades)), 'Notes');
  await shareText('notes.xlsx', XLSX.write(workbook, { type:'base64', bookType:'xlsx' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', true);
}
const escape = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export async function exportPdf(cls: SchoolClass, students: Student[], exams: Exam[], grades: Grade[], student?: Student) {
  const title = student ? `Fiche de ${student.prenom} ${student.nom}` : `Récapitulatif de ${cls.nom}`;
  let body: string;
  if (student) {
    body = `<table><tr><th>Examen</th><th>Date</th><th>Note</th><th>Coefficient</th><th>Commentaire</th></tr>${exams.map(e=>{ const g=grades.find(x=>x.exam_id===e.id&&x.student_id===student.id); return `<tr><td>${escape(e.titre)}</td><td>${escape(e.date)}</td><td>${g?.note == null ? '—' : `${escape(g.note)} / ${escape(e.note_max)}`}</td><td>${escape(e.coefficient)}</td><td>${escape(g?.commentaire)}</td></tr>`; }).join('')}</table><p><strong>Moyenne : ${escape(displayAverage(average(exams,grades,student.id)))}</strong></p>`;
  } else {
    body = `<table>${table(students,exams,grades).map((row,i)=>`<tr>${row.map(cell=>`<${i?'td':'th'}>${escape(cell)}</${i?'td':'th'}>`).join('')}</tr>`).join('')}</table>`;
  }
  const html = `<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#18294a}table{border-collapse:collapse;width:100%;font-size:10px}td,th{border:1px solid #aaa;padding:6px;text-align:left;overflow-wrap:anywhere}th{background:#e9eef8}</style></head><body><h1>${escape(title)}</h1><p>${escape(cls.nom)} — ${escape(cls.annee_scolaire)}</p>${body}</body></html>`;
  const pdf = await Print.printToFileAsync({ html, width: 842, height: 595 });
  await share(pdf.uri, 'application/pdf');
}
