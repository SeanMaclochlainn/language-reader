from language_reader.core.explainer import Explainer
from language_reader.core.explanation_schemas import (
    BreakdownExplanation,
    ExplanationEntry,
    ExplanationResult,
    FuriganaAnnotationExplanation,
    PlainExplanation,
    RomajiAnnotationExplanation,
)
from language_reader.core.models import ExplanationType


class MockExplainer(Explainer):
    def explain(
        self, text: str, prompt: str, explanation_type: ExplanationType
    ) -> ExplanationResult:
        if explanation_type == ExplanationType.PLAIN_EXPLANATION:
            return PlainExplanation(translation=text, note=f"Prompt used: {prompt}")
        if explanation_type == ExplanationType.FURIGANA_ANNOTATIONS:
            return FuriganaAnnotationExplanation(annotations=[])
        if explanation_type == ExplanationType.ROMAJI_ANNOTATIONS:
            return RomajiAnnotationExplanation(annotations=[])
        return BreakdownExplanation(
            entries=[
                ExplanationEntry(
                    source_text=text,
                    reading=text,
                    explanation=f"Prompt used: {prompt}",
                )
            ],
        )
