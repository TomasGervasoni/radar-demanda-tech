-- La IA etiquetaba casi todo como "fullstack" (65% de las ofertas). Para las ya clasificadas se corrige el rol
-- cuando el TÍTULO nombra claramente otro (DevOps, datos, IA, QA, seguridad, mobile, frontend, backend).
-- El prompt del clasificador ya pide el rol más específico, así que las nuevas llegan bien.
UPDATE job j SET profile_id = p.id
FROM profile p
WHERE j.profile_id = (SELECT id FROM profile WHERE slug = 'fullstack')
  AND p.slug = CASE
    WHEN j.title ~* '(devops|\ysre\y|site reliability|infrastructure|infraestructura|platform engineer|cloud engineer|sysadmin|network engineer)' THEN 'devops'
    WHEN j.title ~* '(machine learning|\yml\y|\yai\y|\yia\y|llm|deep learning|\ynlp\y|computer vision|artificial intelligence|inteligencia artificial)' THEN 'ml_ai'
    WHEN j.title ~* '(data (engineer|analyst|scientist)|analista de datos|ingeniero de datos|analytics|business intelligence|\ybi\y|\ydba\y|database|base de datos)' THEN 'data'
    WHEN j.title ~* '(\yqa\y|quality assurance|\ytest|sdet)' THEN 'qa'
    WHEN j.title ~* '(security|seguridad|infosec|pentest|cyber|\ysoc\y)' THEN 'security'
    WHEN j.title ~* '(android|\yios\y|mobile|react native|flutter)' THEN 'mobile'
    WHEN j.title ~* '(front.?end)' THEN 'frontend'
    WHEN j.title ~* '(back.?end)' THEN 'backend'
  END
  AND j.title ~* '(devops|\ysre\y|site reliability|infrastructure|infraestructura|platform engineer|cloud engineer|sysadmin|network engineer|machine learning|\yml\y|\yai\y|\yia\y|llm|deep learning|\ynlp\y|computer vision|artificial intelligence|inteligencia artificial|data (engineer|analyst|scientist)|analista de datos|ingeniero de datos|analytics|business intelligence|\ybi\y|\ydba\y|database|base de datos|\yqa\y|quality assurance|\ytest|sdet|security|seguridad|infosec|pentest|cyber|\ysoc\y|android|\yios\y|mobile|react native|flutter|front.?end|back.?end)';

REFRESH MATERIALIZED VIEW mv_classified_job;
REFRESH MATERIALIZED VIEW mv_job_competency;
