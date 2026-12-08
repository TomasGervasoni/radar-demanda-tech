"""Entrena el modelo propio de la app con las ofertas que la IA ya clasificó.

Son DOS modelos chicos (scikit-learn), cada uno con su train/test split:
  1. `is_it`: ¿la oferta es de IT o no? (etiqueta: si entró al cálculo de IT).
  2. `role`: ¿qué rol es (backend, devops, data...)? (etiqueta: el perfil que dejó la IA; solo ofertas de IT).
Se usa TF-IDF (cuenta qué palabras importan en cada texto) + regresión logística (suma "puntos" por palabra).
Uso:  npm run ml:export   y después   npm run ml:train
"""

import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import joblib
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

ROOT = Path(__file__).resolve().parents[3]
DATASET = ROOT / "data" / "ml" / "dataset.jsonl"
ARTIFACTS = Path(__file__).resolve().parent / "artifacts"
MIN_PER_CLASS = 8  # roles con menos ofertas que esto no alcanzan para entrenar ni evaluar
SEED = 42


def make_text(title: str, description: str) -> str:
    """El título pesa más: se repite 3 veces."""
    return f"{title}. {title}. {title}. {description[:3000]}"


def build_pipeline() -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(lowercase=True, ngram_range=(1, 2), min_df=2, max_features=30000, sublinear_tf=True)),
        ("clf", LogisticRegression(max_iter=2000, class_weight="balanced", C=3.0)),
    ])


def evaluate(name: str, texts: list[str], labels: list[str]) -> tuple[Pipeline, dict]:
    x_train, x_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.2, random_state=SEED, stratify=labels
    )
    model = build_pipeline().fit(x_train, y_train)
    baseline = DummyClassifier(strategy="most_frequent").fit(x_train, y_train)
    report = classification_report(y_test, model.predict(x_test), output_dict=True, zero_division=0)
    base_report = classification_report(y_test, baseline.predict(x_test), output_dict=True, zero_division=0)
    metrics = {
        "name": name,
        "train": len(x_train),
        "test": len(x_test),
        "accuracy": round(report["accuracy"], 3),
        "baselineAccuracy": round(base_report["accuracy"], 3),
        "macroF1": round(report["macro avg"]["f1-score"], 3),
        "classes": {
            c: {k: round(report[c][k], 3) for k in ("precision", "recall", "f1-score")} | {"support": int(report[c]["support"])}
            for c in sorted(set(labels))
        },
    }
    # Para producción se vuelve a entrenar con TODO el dataset (el test ya sirvió para medir).
    return build_pipeline().fit(texts, labels), metrics


def main() -> None:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DATASET
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    texts = [make_text(r["title"], r["description"] or "") for r in rows]
    is_it = ["it" if r["isIt"] else "no_it" for r in rows]

    it_model, it_metrics = evaluate("is_it", texts, is_it)

    it_rows = [r for r in rows if r["isIt"]]
    counts = Counter(r["profile"] for r in it_rows)
    kept = {p for p, n in counts.items() if n >= MIN_PER_CLASS}
    role_rows = [r for r in it_rows if r["profile"] in kept]
    role_model, role_metrics = evaluate(
        "role", [make_text(r["title"], r["description"] or "") for r in role_rows], [r["profile"] for r in role_rows]
    )
    role_metrics["skippedRoles"] = {p: n for p, n in counts.items() if p not in kept}

    ARTIFACTS.mkdir(exist_ok=True)
    joblib.dump({"is_it": it_model, "role": role_model}, ARTIFACTS / "model.joblib")
    metrics = {
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "dataset": len(rows),
        "models": [it_metrics, role_metrics],
    }
    (ARTIFACTS / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
    for m in metrics["models"]:
        print(f"[{m['name']}] train={m['train']} test={m['test']} accuracy={m['accuracy']} "
              f"(base {m['baselineAccuracy']}) F1 macro={m['macroF1']}")


if __name__ == "__main__":
    main()
