-- Nota opcional del seguimiento de una oferta (por qué se descartó, cómo se postuló...). La completa la IA del
-- usuario al devolver el JSON de resultados, o el propio usuario.
ALTER TABLE job_tracking ADD COLUMN note TEXT CHECK (note IS NULL OR length(note) <= 300);
