-- Crea el rol FDE y las competencias aprobadas de IA generativa.
-- No toca las variantes existentes: siguen siendo competencias separadas, a revisar una por una desde el panel de admin.

INSERT INTO profile (slug, name) VALUES ('fde', 'Forward Deployed Engineer') ON CONFLICT (slug) DO NOTHING;

-- "Forward deployed"/FDE en el título es inequívoco: pasa a FDE aunque antes figurara como "otro".
UPDATE job SET profile_id = (SELECT id FROM profile WHERE slug = 'fde')
 WHERE title ~* '(forward.?deployed|\yfde\y)';
-- Roles parecidos: solo si ya eran de tecnología.
UPDATE job SET profile_id = (SELECT id FROM profile WHERE slug = 'fde')
 WHERE title ~* '(deployment engineer|solutions? engineer|implementation engineer|customer engineer|field engineer|applied ai engineer)'
   AND profile_id <> (SELECT id FROM profile WHERE slug = 'other');

-- Competencias canónicas (aprobadas).
INSERT INTO competency (name, type, is_approved) VALUES
  ('LLMs', 'technology', true), ('RAG', 'technology', true), ('AI Agents', 'technology', true),
  ('Prompt Engineering', 'technology', true), ('Bases de datos vectoriales', 'technology', true),
  ('LangChain', 'technology', true), ('OpenAI API', 'technology', true), ('MCP', 'technology', true)
ON CONFLICT DO NOTHING;
UPDATE competency SET is_approved = true
 WHERE type = 'technology' AND name IN ('LLMs', 'RAG', 'AI Agents', 'Prompt Engineering', 'Bases de datos vectoriales', 'LangChain', 'OpenAI API', 'MCP');

REFRESH MATERIALIZED VIEW mv_classified_job;
REFRESH MATERIALIZED VIEW mv_job_competency;
