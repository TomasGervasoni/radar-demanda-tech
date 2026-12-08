"""Tests de la segunda opinión: entrena un modelo mínimo con datos de juguete."""

from ml.train import build_pipeline, make_text


def test_pipeline_aprende_rol_por_palabras():
    textos = [make_text("Backend Developer", "python django api sql")] * 6 + [make_text("Diseñador gráfico", "photoshop branding")] * 6
    etiquetas = ["it"] * 6 + ["no_it"] * 6
    modelo = build_pipeline().fit(textos, etiquetas)
    assert modelo.predict([make_text("Backend Developer", "python api")])[0] == "it"
    assert modelo.predict([make_text("Diseñador gráfico", "branding")])[0] == "no_it"
