-- Clasificación liviana (sin LLM) para la importación automática en la nube: el catálogo por texto + el modelo de ML
-- deciden rol y tecnologías. Se anota con ai_provider = 'rules' para distinguirla de la hecha con Ollama/Gemini.
ALTER TABLE job DROP CONSTRAINT IF EXISTS job_ai_provider_check;
ALTER TABLE job ADD CONSTRAINT job_ai_provider_check CHECK (ai_provider IN ('ollama', 'gemini', 'rules'));
