from abc import ABC, abstractmethod

from openai import OpenAI

from language_reader.core.explanation_schemas import (
    SCHEMA_BY_EXPLANATION_TYPE,
    BreakdownExplanation,
    ExplanationResult,
    FuriganaAnnotationExplanation,
    PlainExplanation,
    RomajiAnnotationExplanation,
)
from language_reader.core.models import ExplanationType


class Explainer(ABC):
    @abstractmethod
    def explain(
        self, text: str, prompt: str, explanation_type: ExplanationType
    ) -> ExplanationResult:
        raise NotImplementedError


class OpenAIExplainer(Explainer):
    def explain(
        self, text: str, prompt: str, explanation_type: ExplanationType
    ) -> ExplanationResult:
        response = OpenAI().responses.parse(
            model="gpt-5.6-sol",
            reasoning={"effort": "low"},
            instructions=prompt,
            input=text,
            text_format=SCHEMA_BY_EXPLANATION_TYPE[explanation_type],
        )
        if (parsed := response.output_parsed) is None:
            raise ValueError("OpenAI returned no parsed payload")
        assert isinstance(
            parsed,
            BreakdownExplanation
            | FuriganaAnnotationExplanation
            | RomajiAnnotationExplanation
            | PlainExplanation,
        )
        return parsed
