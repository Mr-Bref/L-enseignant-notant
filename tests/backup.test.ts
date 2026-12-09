import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { validateBackup } from '../src/services/backup';
const valid = () => ({version:1, exported_at:'2026-12-02T22:00:00Z', classes:[{id:1,nom:'A',annee_scolaire:'2026'}],students:[{id:1,prenom:'A',nom:'B',matricule:null}],class_student:[{class_id:1,student_id:1}],exams:[{id:1,class_id:1,titre:'Test',date:'2026-12-02',note_max:10,coefficient:1}],grades:[{id:1,exam_id:1,student_id:1,note:9,commentaire:null}]});
test('accepte une sauvegarde complète',()=>assert.equal(validateBackup(valid()).version,1));
test('refuse une version inconnue',()=>assert.throws(()=>validateBackup({...valid(),version:2})));
test('refuse une note hors barème',()=>{const b=valid();b.grades[0].note=11;assert.throws(()=>validateBackup(b));});
test('refuse une note sans inscription',()=>{const b=valid();b.class_student=[];assert.throws(()=>validateBackup(b));});
test('refuse des inscriptions en double',()=>{const b=valid();b.class_student.push({class_id:1,student_id:1});assert.throws(()=>validateBackup(b));});
