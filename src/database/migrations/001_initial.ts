// La migration est exécutée dans une transaction par database.ts.
export const initialSchema = `
CREATE TABLE classes (
  id INTEGER PRIMARY KEY,
  nom TEXT NOT NULL,
  annee_scolaire TEXT NOT NULL
);
CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  prenom TEXT NOT NULL,
  nom TEXT NOT NULL,
  matricule TEXT
);
CREATE TABLE class_student (
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, student_id)
);
CREATE TABLE exams (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  titre TEXT NOT NULL,
  date TEXT NOT NULL,
  note_max REAL NOT NULL DEFAULT 20 CHECK (note_max > 0),
  coefficient REAL NOT NULL DEFAULT 1 CHECK (coefficient > 0)
);
CREATE TABLE grades (
  id INTEGER PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  note REAL CHECK (note IS NULL OR note >= 0),
  commentaire TEXT,
  UNIQUE (exam_id, student_id)
);
CREATE INDEX idx_exams_class ON exams(class_id);
CREATE INDEX idx_grades_student ON grades(student_id);

-- Les contraintes inter-tables ne peuvent pas être exprimées par un CHECK SQLite.
CREATE TRIGGER grades_validate_insert BEFORE INSERT ON grades BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM exams e JOIN class_student cs ON cs.class_id = e.class_id
    WHERE e.id = NEW.exam_id AND cs.student_id = NEW.student_id
  ) THEN RAISE(ABORT, 'Eleve absent de la classe') END;
  SELECT CASE WHEN NEW.note > (SELECT note_max FROM exams WHERE id = NEW.exam_id)
    THEN RAISE(ABORT, 'Note superieure au maximum') END;
END;
CREATE TRIGGER grades_validate_update BEFORE UPDATE ON grades BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM exams e JOIN class_student cs ON cs.class_id = e.class_id
    WHERE e.id = NEW.exam_id AND cs.student_id = NEW.student_id
  ) THEN RAISE(ABORT, 'Eleve absent de la classe') END;
  SELECT CASE WHEN NEW.note > (SELECT note_max FROM exams WHERE id = NEW.exam_id)
    THEN RAISE(ABORT, 'Note superieure au maximum') END;
END;
CREATE TRIGGER exams_validate_update BEFORE UPDATE OF note_max, class_id ON exams BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM grades g WHERE g.exam_id = OLD.id AND g.note > NEW.note_max
  ) THEN RAISE(ABORT, 'Maximum inferieur a une note existante') END;
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM grades g WHERE g.exam_id = OLD.id AND NOT EXISTS (
      SELECT 1 FROM class_student cs WHERE cs.class_id = NEW.class_id AND cs.student_id = g.student_id
    )
  ) THEN RAISE(ABORT, 'Eleve absent de la nouvelle classe') END;
END;
-- Retirer un élève d'une classe retire uniquement ses notes dans cette classe.
CREATE TRIGGER class_student_delete_grades BEFORE DELETE ON class_student BEGIN
  DELETE FROM grades WHERE student_id = OLD.student_id
    AND exam_id IN (SELECT id FROM exams WHERE class_id = OLD.class_id);
END;
CREATE TRIGGER class_student_update_grades BEFORE UPDATE OF class_id, student_id ON class_student BEGIN
  SELECT RAISE(ABORT, 'Modifier une inscription par suppression puis ajout');
END;
`;
