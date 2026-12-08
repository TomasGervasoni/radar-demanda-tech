"""Predice el rol de muchas ofertas con el modelo propio. Lee JSON por stdin y escribe JSON por stdout.

Entrada:  [{"id": 1, "title": "...", "description": "..."}]
Salida:   [{"id": 1, "profile": "devops", "confidence": 0.7, "isItProbability": 0.9}]
Lo usa la clasificación liviana (sin LLM) que corre en GitHub Actions: `npm run classify:light`.
"""

import json
import sys

import joblib

from ml.train import ARTIFACTS, make_text


def main() -> None:
    models = joblib.load(ARTIFACTS / "model.joblib")
    jobs = json.load(sys.stdin)
    texts = [make_text(j["title"], j.get("description") or "") for j in jobs]
    if not texts:
        print("[]")
        return
    it_proba = models["is_it"].predict_proba(texts)
    it_index = list(models["is_it"].classes_).index("it")
    role_proba = models["role"].predict_proba(texts)
    roles = models["role"].classes_
    out = []
    for job, ip, rp in zip(jobs, it_proba, role_proba):
        best = int(rp.argmax())
        out.append({
            "id": job["id"],
            "profile": str(roles[best]),
            "confidence": round(float(rp[best]), 3),
            "isItProbability": round(float(ip[it_index]), 3),
        })
    json.dump(out, sys.stdout)


if __name__ == "__main__":
    main()
