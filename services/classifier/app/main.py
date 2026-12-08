"""Servicio HTTP del clasificador. Es sin estado: recibe texto y devuelve JSON validado.

Borrador generado por Ollama (qwen2.5-coder:7b) y corregido por Claude.
"""

import os

from fastapi import FastAPI, HTTPException

from app.models import ClassifyRequest, ClassifyResponse
from app.providers import ClassifierProvider, FallbackClassifier, GeminiProvider, OllamaProvider, ProviderError


def build_providers() -> list[ClassifierProvider]:
    providers: list[ClassifierProvider] = [
        OllamaProvider(
            os.getenv("OLLAMA_URL", "http://localhost:11434"),
            os.getenv("OLLAMA_MODEL", "qwen2.5-coder:7b"),
            float(os.getenv("OLLAMA_TIMEOUT", "180")),
        )
    ]
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:  # Gemini es el respaldo, solo si hay clave
        gemini = GeminiProvider(api_key)
        # CLASSIFIER_PRIMARY=gemini: usa Gemini primero (nube, sin calentar la GPU) y Ollama de respaldo.
        if os.getenv("CLASSIFIER_PRIMARY") == "gemini":
            providers.insert(0, gemini)
            if os.getenv("CLASSIFIER_GEMINI_ONLY") == "1":  # sin GPU: solo nube
                providers.pop()
        else:
            providers.append(gemini)
    return providers


providers = build_providers()
classifier = FallbackClassifier(providers)
app = FastAPI(title="Radar - clasificador")


@app.get("/health")
def health() -> dict[str, object]:
    return {"status": "ok", "providers": [p.name for p in providers]}


@app.post("/classify", response_model=ClassifyResponse)
def classify(request: ClassifyRequest) -> ClassifyResponse:
    # def (no async): FastAPI lo corre en un hilo aparte y no bloquea el servidor mientras la IA piensa.
    try:
        provider, classification = classifier.classify(request.title, request.description)
    except ProviderError as error:
        raise HTTPException(status_code=502, detail=f"No se pudo clasificar la oferta: {error}") from error
    return ClassifyResponse(provider=provider, classification=classification)
