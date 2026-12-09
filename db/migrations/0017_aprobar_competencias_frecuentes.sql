-- Aprueba competencias frecuentes y de nombre limpio para que mv_job_competency las incluya; hoy se pierde el 89% de los requisitos (13.623 de 15.245) porque apuntan a competencias sin aprobar.
-- El umbral de ofertas distintas es 3. Para revertir, usar los ids guardados en competency_aprobadas_0017: UPDATE competency SET is_approved = false WHERE id IN (SELECT competency_id FROM competency_aprobadas_0017).

CREATE TABLE IF NOT EXISTS competency_aprobadas_0017 (
  competency_id INTEGER PRIMARY KEY
);

WITH frecuencia AS (
  SELECT o.competency_id, count(DISTINCT r.job_id) AS ofertas_distintas
  FROM requirement r
  JOIN requirement_option o ON o.requirement_id = r.id
  GROUP BY o.competency_id
), candidatas AS (
  SELECT c.id
  FROM competency c
  JOIN frecuencia f ON f.competency_id = c.id
  WHERE NOT c.is_approved
    AND c.type IN ('technology', 'certification') -- las habilidades blandas quedan fuera: vienen en varios idiomas y variantes, se normalizan por alias
    AND f.ofertas_distintas >= 3
    AND length(c.name) BETWEEN 2 AND 32
    AND cardinality(regexp_split_to_array(btrim(c.name), ' +')) <= 4
    AND c.name !~ '(: |; |\.$)'
    AND c.name !~* '^(or|and|y|o|e|with|con|experience|experiencia|conocimientos|conocimiento|knowledge|ability|capacidad|manejo|dominio|years|años|strong|solid|sólido|good|buen|buena|proven|hands-on|familiarity|understanding|comprensión|proficiency|excellent|excelente|bachelor|degree|título|licenciatura|ingeniería|ingenieria|engineering degree|background|passion|pasión)( |$)'
    AND c.name !~* '(^| )(años|years|experience en|experiencia en|degree|grado|carrera)( |$)'
    AND c.name !~* '^(ingenier|inform[aá]tica|healthcare|web$|engineering$|matem[aá]tica|telecomunicaciones|crm$|compliance$|innovaci)'
    AND lower(btrim(c.name)) NOT IN ('software engineer', 'developer', 'desarrollador', 'ingeniero de software', 'engineer', 'analyst', 'analista')
), respaldo AS (
  INSERT INTO competency_aprobadas_0017 (competency_id)
  SELECT id FROM candidatas
  ON CONFLICT (competency_id) DO NOTHING
)
UPDATE competency c
SET is_approved = true
WHERE c.id IN (SELECT id FROM candidatas);

REFRESH MATERIALIZED VIEW mv_classified_job;
REFRESH MATERIALIZED VIEW mv_job_competency;
