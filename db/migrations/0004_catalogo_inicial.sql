-- Catálogo inicial de competencias aprobadas (borrador de Ollama, revisado y completado por Claude).
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('JavaScript', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['javascript', 'js', 'node', 'nodejs']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('TypeScript', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['typescript', 'ts', 'tsc']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Python', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['python', 'py']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Java', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['java', 'javac', 'jvm']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('C#', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['c#', 'csharp']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Go', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['go', 'golang']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('PHP', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['php']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Ruby', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['ruby', 'rb']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Kotlin', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['kotlin', 'kt']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Swift', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['swift']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Rust', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['rust', 'rs', 'rustup']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('C++', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['c++', 'cpp', 'g++']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('C', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['c']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Scala', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['scala', 'sbt']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Dart', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['dart']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('SQL', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['sql', 'sqlite']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('HTML', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['html']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('CSS', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['css']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Bash', 'technology', 'language', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['bash']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('React', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['react', 'reactjs', 'react.js']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Angular', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['angular']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Vue.js', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['vue.js', 'vue', 'vue3.x', 'vuejs']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Next.js', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['next.js', 'nextjs', 'next']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Nuxt', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['nuxt']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Svelte', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['svelte']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Node.js', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['node.js']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Express', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['express', 'express.js']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('NestJS', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['nestjs', 'nest']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Django', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['django']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Flask', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['flask']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('FastAPI', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['fastapi']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Spring Boot', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['spring boot', 'springboot', 'spring']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('.NET', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['.net', 'net', 'dotnet', '.net core']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Laravel', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['laravel']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Ruby on Rails', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['ruby on rails', 'ror', 'rails']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('React Native', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['react native', 'reactnative', 'rn', 'reactn', 'react.native', 'react-native']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Flutter', 'technology', 'framework', TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['flutter']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Android', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['android']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('iOS', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['ios']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('PostgreSQL', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['postgresql', 'postgres']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('MySQL', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['mysql']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('SQL Server', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['sql server', 'mssql', 'microsoft sql server']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Oracle', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['oracle']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('MongoDB', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['mongodb']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Redis', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['redis']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Elasticsearch', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['elasticsearch']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('DynamoDB', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['dynamodb']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Firebase', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['firebase']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('AWS', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['aws']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Azure', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['azure']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Google Cloud', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['google cloud', 'gcp', 'google cloud platform']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Docker', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['docker']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Kubernetes', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['kubernetes', 'k8s']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Terraform', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['terraform']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Ansible', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['ansible']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Jenkins', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['jenkins']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('GitHub Actions', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['github actions']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('GitLab CI', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['gitlab ci']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Git', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['git']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Linux', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['linux']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Kafka', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['kafka']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('RabbitMQ', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['rabbitmq']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('GraphQL', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['graphql']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('REST APIs', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['rest apis', 'rest', 'api rest', 'apis restful', 'restful apis', 'rest api']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('gRPC', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['grpc']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Microservicios', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['microservicios', 'microservices']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('CI/CD', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['ci/cd', 'cicd']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Spark', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['spark']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Airflow', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['airflow']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('dbt', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['dbt']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Snowflake', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['snowflake']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Databricks', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['databricks']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Power BI', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['power bi']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Tableau', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['tableau']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Excel', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['excel']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Pandas', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['pandas']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('NumPy', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['numpy']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Scikit-learn', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['scikit-learn']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('TensorFlow', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['tensorflow']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('PyTorch', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['pytorch']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('LLMs', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['llms', 'llm', 'large language models']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Machine Learning', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['machine learning', 'ml', 'aprendizaje automático']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Jest', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['jest']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Cypress', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['cypress']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Selenium', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['selenium']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Playwright', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['playwright']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Figma', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['figma']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Tailwind CSS', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['tailwind css']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Redux', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['redux']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Agile', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['agile']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Scrum', 'technology', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['scrum']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Inglés', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['inglés', 'english', 'ingles']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Comunicación', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['comunicación']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Trabajo en equipo', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['trabajo en equipo']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Liderazgo', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['liderazgo']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Autonomía', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['autonomía']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Resolución de problemas', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['resolución de problemas']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Pensamiento analítico', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['pensamiento analítico']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Proactividad', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['proactividad']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Orientación al cliente', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['orientación al cliente']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Adaptabilidad', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['adaptabilidad']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Aprendizaje continuo', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['aprendizaje continuo']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Organización', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['organización']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Pensamiento crítico', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['pensamiento crítico']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Colaboración con otras áreas', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['colaboración con otras áreas']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Portugués', 'soft_skill', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['portugués']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Portfolio', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['portfolio']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('GitHub', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['github']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Proyectos demostrables', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['proyectos demostrables']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Título universitario', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['título universitario']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('1+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['1+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('2+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['2+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('3+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['3+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('4+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['4+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('5+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['5+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('7+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['7+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('10+ años de experiencia', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['10+ años de experiencia']) AS a;
WITH c AS (INSERT INTO competency (name, type, subtype, is_approved) VALUES ('Experiencia en startups', 'evidence', NULL, TRUE) RETURNING id)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['experiencia en startups']) AS a;
