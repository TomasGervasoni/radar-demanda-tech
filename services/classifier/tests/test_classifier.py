"""Tests del clasificador sin IA real: se usan proveedores falsos."""

from fastapi.testclient import TestClient

from app import main
from app.models import Classification
from app.providers import FallbackClassifier, ProviderError

VALID = Classification(
    profile="backend",
    seniority="junior",
    workMode="remote",
    jobType="employment",
    countries=["Argentina"],
    requirements=[{"kind": "required", "options": [{"name": "React", "type": "technology"}, {"name": "Vue", "type": "technology"}]}],
)


class FakeProvider:
    def __init__(self, name, failures=0):
        self.name = name
        self.failures = failures
        self.calls = 0

    def classify(self, title, description):
        self.calls += 1
        if self.calls <= self.failures:
            raise ProviderError(f"{self.name} caído")
        return VALID


def test_usa_el_primer_proveedor_si_responde():
    ollama = FakeProvider("ollama")
    assert FallbackClassifier([ollama]).classify("t", "d") == ("ollama", VALID)


def test_reintenta_una_vez_el_mismo_proveedor():
    ollama = FakeProvider("ollama", failures=1)
    assert FallbackClassifier([ollama]).classify("t", "d")[0] == "ollama"
    assert ollama.calls == 2


def test_pasa_a_gemini_si_ollama_falla_dos_veces():
    ollama, gemini = FakeProvider("ollama", failures=2), FakeProvider("gemini")
    assert FallbackClassifier([ollama, gemini]).classify("t", "d")[0] == "gemini"


def test_falla_si_todos_fallan():
    try:
        FallbackClassifier([FakeProvider("ollama", failures=5)]).classify("t", "d")
    except ProviderError as error:
        assert "ollama caído" in str(error)
    else:
        raise AssertionError("debería fallar")


def test_alternativas_quedan_como_un_solo_requisito():
    assert len(VALID.requirements) == 1
    assert [o.name for o in VALID.requirements[0].options] == ["React", "Vue"]


def test_endpoint_devuelve_502_con_mensaje_claro(monkeypatch):
    monkeypatch.setattr(main, "classifier", FallbackClassifier([FakeProvider("ollama", failures=5)]))
    response = TestClient(main.app).post("/classify", json={"title": "Dev", "description": "Python"})
    assert response.status_code == 502
    assert "No se pudo clasificar" in response.json()["detail"]


def test_endpoint_devuelve_la_clasificacion(monkeypatch):
    monkeypatch.setattr(main, "classifier", FallbackClassifier([FakeProvider("ollama")]))
    response = TestClient(main.app).post("/classify", json={"title": "Dev", "description": "Python"})
    assert response.status_code == 200
    assert response.json()["provider"] == "ollama"
