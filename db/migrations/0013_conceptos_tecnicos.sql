-- Conceptos técnicos que piden también los puestos de gestión (manager, director, product): estructuras de
-- datos, diseño de sistemas, arquitectura de software y patrones de diseño. Se unifican las variantes
-- (por nombre) en una sola competencia aprobada y las demás quedan como alias.
CREATE TEMP TABLE merge_map(from_name text, to_name text);
INSERT INTO merge_map VALUES
 ('Data structures','Estructuras de datos'),
 ('System design','Diseño de sistemas'),
 ('Arquitectura de sistemas','Diseño de sistemas'),
 ('Diseño de sistemas escalables','Diseño de sistemas'),
 ('Diseño de arquitectura de software','Arquitectura de software'),
 ('Diseño de arquitectura','Arquitectura de software'),
 ('Design Patterns','Patrones de diseño');

UPDATE competency SET name = 'Diseño de sistemas' WHERE name = 'System design' AND type = 'technology'
  AND NOT EXISTS (SELECT 1 FROM competency WHERE name = 'Diseño de sistemas');
DELETE FROM merge_map WHERE from_name = 'Diseño de sistemas';

CREATE TEMP TABLE ids AS
 SELECT f.id AS from_id, t.id AS to_id FROM merge_map m
 JOIN competency f ON f.name = m.from_name JOIN competency t ON t.name = m.to_name AND t.type = 'technology'
 WHERE f.id <> t.id;
-- 'System design' se renombró arriba; sus variantes ahora apuntan a 'Diseño de sistemas'.
INSERT INTO ids SELECT f.id, t.id FROM competency f, competency t
 WHERE t.name = 'Diseño de sistemas' AND f.name IN ('Arquitectura de sistemas', 'Diseño de sistemas escalables') AND f.id <> t.id
   AND NOT EXISTS (SELECT 1 FROM ids WHERE from_id = f.id);

DELETE FROM requirement_option o USING ids m
 WHERE o.competency_id = m.from_id
   AND EXISTS (SELECT 1 FROM requirement_option o2 WHERE o2.requirement_id = o.requirement_id AND o2.competency_id = m.to_id);
UPDATE requirement_option o SET competency_id = m.to_id FROM ids m WHERE o.competency_id = m.from_id;
INSERT INTO competency_alias(alias, competency_id)
 SELECT lower(c.name), m.to_id FROM ids m JOIN competency c ON c.id = m.from_id ON CONFLICT DO NOTHING;

INSERT INTO competency_alias(alias, competency_id)
 SELECT a.alias, c.id FROM (VALUES
   ('Estructuras de datos','data structure'), ('Estructuras de datos','algoritmos y estructuras de datos'),
   ('Diseño de sistemas','system architecture'), ('Diseño de sistemas','diseño de sistemas distribuidos'),
   ('Arquitectura de software','software architecture'), ('Patrones de diseño','design patterns')
 ) a(name, alias) JOIN competency c ON c.name = a.name AND c.type = 'technology' ON CONFLICT DO NOTHING;

DELETE FROM competency c USING ids m WHERE c.id = m.from_id
  AND NOT EXISTS (SELECT 1 FROM requirement_option o WHERE o.competency_id = c.id);
UPDATE competency SET is_approved = true
 WHERE type = 'technology' AND name IN ('Estructuras de datos', 'Diseño de sistemas', 'Arquitectura de software', 'Patrones de diseño');

REFRESH MATERIALIZED VIEW mv_classified_job;
REFRESH MATERIALIZED VIEW mv_job_competency;
