"""Proveedores de IA detrás de una interfaz común (RF-04).

Borrador generado por Ollama (qwen2.5-coder:7b) y corregido por Claude:
se quitaron modelos duplicados, el prompt quedó en un solo lugar, Gemini recibe el texto
de la oferta y el respaldo reintenta una vez antes de pasar al siguiente proveedor (RF-05).
"""

from typing import Protocol

import json
import re
import time

import httpx
from pydantic import ValidationError

from app.models import Classification, ProviderName

PROMPT = """Sos un analista del mercado laboral tech. De la oferta de trabajo que te paso, extraé TODAS las competencias que pide, de cuatro tipos:
- technology: lenguajes, frameworks, bases de datos, nubes y herramientas (Python, React, PostgreSQL, AWS, Docker).
- soft_skill: comunicación, trabajo en equipo, inglés, liderazgo, autonomía.
- certification: certificaciones con nombre propio (AWS Certified Solutions Architect, PL-300, AZ-900).
- evidence: portfolio, GitHub, proyectos demostrables, años de experiencia ("3+ años de experiencia").
Cada requisito es indispensable (required) o deseable (nice_to_have). "Excluyente", "requerido", "must have" = required. "Plus", "deseable", "valorable", "nice to have" o una sección de Deseables = nice_to_have. Si no se aclara = required.
Si la oferta acepta alternativas ("React o Vue", "AWS, GCP or Azure") van como UN solo requisito con varias options.
Usá el nombre más común y oficial de cada tecnología ("React", no "ReactJS"; "Node.js", no "node").
name es SOLO el nombre corto de la competencia, de 1 a 4 palabras: "Go", "Microservicios", "Inglés", "3+ años de experiencia". Nunca "Experiencia en ...".
No incluyas las tareas del puesto, el negocio de la empresa ni beneficios: solo lo que la persona tiene que saber o tener. Máximo 20 requisitos, los más importantes.
jobType es freelance solo si la oferta dice contrato por proyecto o freelance; si no, employment.
Las habilidades blandas y la evidencia van SIEMPRE en español y, si corresponde, con uno de estos nombres exactos: Inglés, Portugués, Comunicación, Trabajo en equipo, Liderazgo, Autonomía, Resolución de problemas, Pensamiento analítico, Proactividad, Orientación al cliente, Adaptabilidad, Aprendizaje continuo, Organización, Pensamiento crítico, Colaboración con otras áreas, Portfolio, GitHub, Proyectos demostrables, Título universitario, Experiencia en startups, N+ años de experiencia (N = 1, 2, 3, 4, 5, 7 o 10, redondeando hacia abajo).
profile es el rol del puesto: elegí el MÁS ESPECÍFICO. devops = DevOps, SRE, cloud, infraestructura, plataforma, sysadmin, redes; ml_ai = machine learning, IA, LLMs, deep learning, visión por computadora; data = analista de datos, ingeniería de datos, BI, DBA, bases de datos; security = ciberseguridad; fde = Forward Deployed Engineer (ingeniero que se integra con el cliente para implementar y desplegar soluciones, hoy sobre todo de IA); qa = testing y calidad; mobile = Android, iOS, React Native, Flutter; frontend o backend si el puesto es solo de un lado. fullstack SOLO si el puesto pide claramente frontend y backend a la vez. other = si no es de tecnología. countries son los países donde se puede trabajar (vacío si no se dice).
Respondé SOLO con JSON que cumpla el esquema."""


MAX_CHARS = 3500


class ProviderError(Exception):
    """Un proveedor no respondió o devolvió algo que no cumple el esquema."""


class ClassifierProvider(Protocol):
    name: ProviderName

    def classify(self, title: str, description: str) -> Classification: ...


def user_message(title: str, description: str) -> str:
    return f"Título: {title}\n\nDescripción:\n{description}"


class OllamaProvider:
    name: ProviderName = "ollama"

    def __init__(self, base_url: str = "http://localhost:11434", model: str = "qwen2.5-coder:7b", timeout: float = 60.0):
        self.base_url = base_url
        self.model = model
        self.timeout = timeout

    def classify(self, title: str, description: str) -> Classification:
        try:
            response = httpx.post(
                f"{self.base_url}/api/chat",
                json={
                    "model": self.model,
                    "stream": False,
                    # Salida estructurada: Ollama obliga al modelo a respetar el esquema JSON.
                    "format": Classification.model_json_schema(),
                    "options": {"temperature": 0},
                    "messages": [
                        {"role": "system", "content": PROMPT},
                        {"role": "user", "content": user_message(title, description)},
                    ],
                },
                timeout=self.timeout,
            )
            response.raise_for_status()
            return Classification.model_validate_json(response.json()["message"]["content"])
        except (httpx.HTTPError, KeyError, ValueError, ValidationError) as error:
            raise ProviderError(f"Ollama falló: {error}") from error


class GeminiProvider:
    name: ProviderName = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-3.5-flash"):
        from google import genai

        self.client = genai.Client(api_key=api_key)
        self.model = model

    def classify(self, title: str, description: str, _retries: int = 0) -> Classification:
        try:
            response = self.client.models.generate_content(
                model=self.model,
                contents=user_message(title, description),
                config={
                    # El esquema completo es demasiado grande para forzarlo en el servidor de Gemini
                    # ("too many states"): se pide JSON, se incluye el esquema como texto y se valida acá.
                    "system_instruction": PROMPT + "\n\nRespondé SOLO un JSON que cumpla este esquema:\n" + json.dumps(Classification.model_json_schema()),
                    "response_mime_type": "application/json",
                    "temperature": 0,
                },
            )
            return Classification.model_validate_json(response.text or "")
        except Exception as error:  # el SDK lanza varios tipos de error
            if "429" in str(error) and _retries < 4:
                # Capa gratuita: pocas consultas por minuto. Se espera lo que indica Gemini y se reintenta.
                m = re.search(r"retry in ([0-9.]+)s", str(error))
                time.sleep(min(float(m.group(1)) if m else 15.0, 60.0) + 1)
                return self.classify(title, description, _retries + 1)
            raise ProviderError(f"Gemini falló: {error}") from error


class FallbackClassifier:
    """Prueba cada proveedor en orden; reintenta una vez cada uno antes de pasar al siguiente."""

    def __init__(self, providers: list[ClassifierProvider]):
        if not providers:
            raise ValueError("Hace falta al menos un proveedor")
        self.providers = providers

    def classify(self, title: str, description: str) -> tuple[ProviderName, Classification]:
        errors: list[str] = []
        for provider in self.providers:
            for _attempt in range(2):
                try:
                    return provider.name, provider.classify(title, description)
                except ProviderError as error:
                    errors.append(str(error))
        raise ProviderError(" | ".join(errors))
