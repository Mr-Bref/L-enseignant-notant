export interface SchoolClass { id: number; nom: string; annee_scolaire: string }
export interface Student { id: number; prenom: string; nom: string; matricule: string | null }
export interface ClassStudent { class_id: number; student_id: number }
export interface Exam { id: number; class_id: number; titre: string; date: string; note_max: number; coefficient: number }
export interface Grade { id: number; exam_id: number; student_id: number; note: number | null; commentaire: string | null }
