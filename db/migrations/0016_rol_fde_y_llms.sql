-- Rol "Forward Deployed Engineer" (FDE) y conceptos de IA generativa en el catálogo.
-- 1) Perfil nuevo `fde`: las ofertas cuyo TÍTULO nombra el rol salen de "otro/fullstack/ml_ai" y pasan a FDE.
-- 2) Catálogo aprobado de LLMs y afines (RAG, agentes, prompt engineering, vectoriales, LangChain, OpenAI API, MCP).
--    Las variantes con nombres parecidos se unifican en ellas (quedan como alias), como en la migración 0013.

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

-- Variantes -> canónica, por nombre completo (nada de coincidencias a medias).
CREATE TEMP TABLE merge_map(to_name text, pattern text);
INSERT INTO merge_map VALUES
 ('LLMs', '^(llms?|large language models?( \(llms?\))?|llm (apis?|integrations?|applications?|development)|experiencia en llms|llm and ai api integrations|llm tools and apis|llm-based products|llm features|llm pipelines)$'),
 ('RAG', '^(rag|rag (pipelines?|systems?|architectures?|applications?)|retrieval.augmented generation( \(rag\))?|retrieval augmented generation|rag y bases vectoriales)$'),
 ('AI Agents', '^((ai |llm )?agents?|agentes( de ia| autónomos| inteligentes)?|agentic (ai|systems|workflows)|ai agent frameworks?|agent frameworks?|agent orchestration|building ai agents|experience building ai agents|agentes y tool calling)$'),
 ('Prompt Engineering', '^(prompt(s)? engineering|prompt design|prompting|ingeniería de prompts|diseño de prompts|prompt engineering techniques)$'),
 ('Bases de datos vectoriales', '^(vector (databases?|stores?|search|db)|bases (de datos )?vectoriales|embeddings and vector databases|vector databases? \(.*\))$'),
 ('LangChain', '^(langchain|langgraph|langchain / langgraph|langchain y langgraph)$'),
 ('OpenAI API', '^(openai|openai apis?|openai api integration)$'),
 ('MCP', '^(mcp|model context protocol( \(mcp\))?)$');

CREATE TEMP TABLE ids AS
 SELECT f.id AS from_id, t.id AS to_id FROM merge_map m
 JOIN competency t ON t.name = m.to_name AND t.type = 'technology'
 JOIN competency f ON f.type = 'technology' AND lower(f.name) ~ m.pattern AND f.id <> t.id;

DELETE FROM requirement_option o USING ids m
 WHERE o.competency_id = m.from_id
   AND EXISTS (SELECT 1 FROM requirement_option o2 WHERE o2.requirement_id = o.requirement_id AND o2.competency_id = m.to_id);
-- Si una misma oferta tenía dos variantes que se funden en la misma canónica, queda una sola opción.
DELETE FROM requirement_option o USING requirement_option o2, ids a, ids b
 WHERE o.competency_id = a.from_id AND o2.competency_id = b.from_id AND a.to_id = b.to_id
   AND o.requirement_id = o2.requirement_id AND o.competency_id > o2.competency_id;
UPDATE requirement_option o SET competency_id = m.to_id FROM ids m WHERE o.competency_id = m.from_id;
INSERT INTO competency_alias(alias, competency_id)
 SELECT lower(c.name), m.to_id FROM ids m JOIN competency c ON c.id = m.from_id ON CONFLICT DO NOTHING;
INSERT INTO competency_alias(alias, competency_id)
 SELECT a.alias, c.id FROM (VALUES
   ('LLMs','large language model'), ('LLMs','gpt'), ('RAG','retrieval augmented generation'), ('AI Agents','agentic'),
   ('Prompt Engineering','prompt engineering'), ('Bases de datos vectoriales','pgvector'), ('Bases de datos vectoriales','pinecone'),
   ('Bases de datos vectoriales','chroma'), ('Bases de datos vectoriales','embeddings'), ('LangChain','langgraph'),
   ('OpenAI API','openai'), ('MCP','model context protocol')
 ) a(name, alias) JOIN competency c ON c.name = a.name AND c.type = 'technology' ON CONFLICT DO NOTHING;

DELETE FROM competency c USING ids m WHERE c.id = m.from_id
  AND NOT EXISTS (SELECT 1 FROM requirement_option o WHERE o.competency_id = c.id);

REFRESH MATERIALIZED VIEW mv_classified_job;
REFRESH MATERIALIZED VIEW mv_job_competency;
