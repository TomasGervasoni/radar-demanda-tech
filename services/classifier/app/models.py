"""Modelos Pydantic: el mismo contrato que ClassificationSchema en packages/shared (Zod).

Borrador generado por Ollama (qwen2.5-coder:7b) y corregido por Claude:
se cambiaron los Enum por Literal (el JSON queda igual al de Zod) y se usó la API de Pydantic v2.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Profile = Literal["backend", "frontend", "fullstack", "mobile", "data", "devops", "qa", "ml_ai", "security", "fde", "other"]
Seniority = Literal["no_experience", "junior", "semi_senior", "senior", "expert"]
WorkMode = Literal["remote", "hybrid", "on_site"]
JobType = Literal["employment", "freelance"]
RequirementKind = Literal["required", "nice_to_have"]
CompetencyType = Literal["technology", "soft_skill", "certification", "evidence"]
ProviderName = Literal["ollama", "gemini"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Option(Strict):
    name: str = Field(min_length=1, max_length=40)
    type: CompetencyType


class Requirement(Strict):
    """RN-02: un requisito es un grupo de alternativas; se cumple con cualquiera."""

    kind: RequirementKind
    options: list[Option] = Field(min_length=1, max_length=6)


class Classification(Strict):
    profile: Profile
    seniority: Seniority | None
    workMode: WorkMode | None
    jobType: JobType
    countries: list[str] = Field(max_length=30)
    requirements: list[Requirement] = Field(max_length=20)


class ClassifyRequest(Strict):
    title: str = Field(min_length=1)
    description: str


class MlOpinion(Strict):
    """Segunda opinión del modelo propio: rol más probable y confianza."""

    profile: Profile
    confidence: float
    isItProbability: float


class ClassifyResponse(Strict):
    provider: ProviderName
    classification: Classification
    mlOpinion: MlOpinion | None = None
