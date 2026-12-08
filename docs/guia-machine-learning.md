# Guía de aprendizaje: el modelo propio de Machine Learning

Esta guía explica, sin jerga, cómo se hizo el modelo que **aprende de las ofertas ya clasificadas**.
Código: `services/classifier/ml/train.py` (entrenamiento), `services/classifier/app/second_opinion.py`
(uso en la app) y `apps/api/src/modules/classification/export-dataset.ts` (datos).

## 1. ¿Qué es Machine Learning, en una frase?

En vez de escribir reglas a mano ("si el título dice *devops*, es DevOps"), se le muestran **muchos
ejemplos ya resueltos** a un programa y él descubre solo qué palabras se asocian con cada respuesta.
Después, ante una oferta nueva, **predice** la respuesta.

## 2. Qué problema resuelve acá

La IA generativa (Ollama / Gemini) clasifica cada oferta, pero es **lenta, usa la placa de video y a veces
se equivoca**. Un modelo chico de ML responde en milisegundos, gratis y sin GPU. Lo usamos como **segunda
opinión**: si el modelo propio y la IA no coinciden en el rol, esa oferta merece una mirada.
Son dos preguntas:

1. **¿Es una oferta de IT o no?**
2. **¿Qué rol es?** (backend, frontend, devops, datos, QA, ML/IA, seguridad...)

## 3. Paso a paso

1. **Juntar ejemplos** (`npm run ml:export`). Se exportan a `data/ml/dataset.jsonl` las ofertas ya
   clasificadas: título, descripción, el rol que dejó la IA y si entró al cálculo de IT. Cada una es un
   ejemplo con su "respuesta correcta" (a esa respuesta se la llama *etiqueta*).
2. **Separar para examinar** (*train/test split*). El 80% de las ofertas se usa para **aprender** y el 20%
   se guarda como **examen**: ofertas que el modelo nunca vio. Si se evaluara con las mismas ofertas con
   las que aprendió, sería como tomar un examen con las respuestas a la vista.
3. **Convertir texto en números** (*TF-IDF*). Un programa no entiende palabras, entiende números.
   TF-IDF cuenta cuánto aparece cada palabra en una oferta y la "descuenta" si aparece en todas
   (*the*, *experience*...). Así las palabras que **distinguen** (*kubernetes*, *terraform*, *flutter*)
   pesan más. El título se repite 3 veces porque dice mucho del rol.
4. **Aprender** (*regresión logística*). Es un modelo simple: a cada palabra le asigna "puntos" a favor o en
   contra de cada rol y suma. Se eligió simple a propósito: se entrena en segundos, no necesita GPU y se
   puede explicar.
5. **Examinar** (métricas). Se le dan las ofertas del examen sin la respuesta y se compara con la real:
   - **Accuracy:** de cada 100 ofertas, cuántas acierta.
   - **Precision:** cuando dice "es DevOps", ¿cuántas veces tiene razón? (poca precision = muchos falsos avisos)
   - **Recall:** de todas las ofertas que **sí** eran DevOps, ¿cuántas encontró? (poco recall = se le escapan)
   - **F1:** un solo número que mezcla precision y recall (1 es perfecto, 0 es inútil).
   - **Línea base:** qué accuracy tendría un modelo "tonto" que siempre responde la clase más común.
     Si el modelo no le gana a la línea base, no aprendió nada útil.
6. **Entrenar de nuevo con todo y guardar** (`npm run ml:train`). Ya medido, se vuelve a entrenar con el 100%
   de las ofertas y se guarda en `services/classifier/ml/artifacts/model.joblib` junto a `metrics.json`.
7. **Usarlo.** El servicio del clasificador carga el modelo y:
   - agrega `mlOpinion` (rol más probable, confianza y probabilidad de IT) a cada respuesta de `/classify`;
   - expone `POST /ml/predict` (predicción rápida) y `GET /ml/metrics` (las métricas);
   - `npm run classify` cuenta en cuántas ofertas coincide con la IA;
   - el panel **/admin/datos** muestra las métricas.

## 4. Resultados de la primera corrida (796 ofertas)

| Modelo | Accuracy | Línea base | F1 promedio |
| --- | --- | --- | --- |
| ¿Es de IT? | 72% | 68% | 0.71 |
| ¿Qué rol es? | 57% | 34% | 0.49 |

**Cómo leerlo con honestidad:** el modelo de rol casi duplica a la línea base, así que aprendió algo real,
pero con ~800 ofertas y roles poco frecuentes todavía **no reemplaza** a la IA: sirve como segunda opinión.
El modelo "¿es de IT?" apenas le gana a la línea base porque su etiqueta sale de reglas con ruido
(filtros por título y por tecnologías aprobadas). **Mejora con más datos**: cada día entran ofertas nuevas;
volver a correr `npm run ml:export` y `npm run ml:train` actualiza todo.

## 5. Límites y buenas prácticas

- **Las etiquetas vienen de la IA**, que también se equivoca: el modelo aprende sus errores. Para mejorarlo
  hay que corregir clasificaciones en el panel de admin y reentrenar.
- **Clases con pocas ofertas** (menos de 8) se saltean: no alcanzan para aprender ni para examinar.
- **Sobreajuste** (*overfitting*): memorizar en vez de aprender. Por eso existe el examen separado.
- El archivo del modelo no se sube a git: se regenera con los dos comandos.

## 6. Cómo seguir aprendiendo (gratis)

- **Kaggle Learn, "Intro to Machine Learning"** (con certificado de finalización gratuito): cubre justo
  lo de esta guía (train/test, sobreajuste, modelos simples).
- **freeCodeCamp, "Machine Learning with Python"** (certificación gratuita con proyectos): más largo, usa
  scikit-learn, la misma librería de este modelo.

Antes de ponerlos en el CV, verificá en cada sitio que el certificado siga siendo gratuito.
