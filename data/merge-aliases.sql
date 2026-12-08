BEGIN;
CREATE TEMP TABLE merge_map(from_id int, to_id int);
INSERT INTO merge_map VALUES
 (1849,99),(4256,99),(739,99),(871,99),(1076,99),
 (4872,66),(3699,66),(674,66),(5435,66),(2156,66),(5152,66),(865,66),(3515,66),(5354,66),(2547,66);
DELETE FROM requirement_option o USING merge_map m
 WHERE o.competency_id = m.from_id
   AND EXISTS (SELECT 1 FROM requirement_option o2 WHERE o2.requirement_id = o.requirement_id AND o2.competency_id = m.to_id);
UPDATE requirement_option o SET competency_id = m.to_id FROM merge_map m WHERE o.competency_id = m.from_id;
INSERT INTO competency_alias(alias, competency_id)
 SELECT lower(c.name), m.to_id FROM merge_map m JOIN competency c ON c.id = m.from_id ON CONFLICT DO NOTHING;
COMMIT;
