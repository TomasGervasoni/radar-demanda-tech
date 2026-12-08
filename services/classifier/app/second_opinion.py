"""Segunda opinión del modelo propio (scikit-learn): predicción rápida y barata, sin IA generativa.

Se carga el modelo entrenado con `npm run ml:train`. Si todavía no existe, todo devuelve None y el
resto del servicio sigue funcionando igual.
"""

import json
from pathlib import Path
from typing import Any

import joblib

from ml.train import ARTIFACTS, make_text

_MODEL_PATH = ARTIFACTS / "model.joblib"
_METRICS_PATH = ARTIFACTS / "metrics.json"
_models: dict[str, Any] | None = None


def _load() -> dict[str, Any] | None:
    global _models
    if _models is None and _MODEL_PATH.exists():
        _models = joblib.load(_MODEL_PATH)
    return _models


def predict(title: str, description: str) -> dict[str, object] | None:
    """Rol y probabilidad de que sea IT, o None si no hay modelo entrenado."""
    models = _load()
    if models is None:
        return None
    text = [make_text(title, description)]
    it_proba = models["is_it"].predict_proba(text)[0]
    it_classes = list(models["is_it"].classes_)
    role_proba = models["role"].predict_proba(text)[0]
    best = int(role_proba.argmax())
    return {
        "isItProbability": round(float(it_proba[it_classes.index("it")]), 3),
        "profile": str(models["role"].classes_[best]),
        "confidence": round(float(role_proba[best]), 3),
    }


def metrics() -> dict[str, object] | None:
    if not _METRICS_PATH.exists():
        return None
    return json.loads(Path(_METRICS_PATH).read_text(encoding="utf-8"))
