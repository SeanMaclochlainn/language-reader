from pydantic import BaseModel, ConfigDict, Field

from language_reader.core.models import ExplanationType


class ResultModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ExplanationEntry(ResultModel):
    source_text: str
    reading: str | None = Field(
        default=None,
        description=(
            "Kana reading for source_text. Use hiragana or katakana. "
            "Leave null when the reading would be identical to source_text."
        ),
    )
    explanation: str


class BreakdownExplanation(ResultModel):
    entries: list[ExplanationEntry]


class AnnotatedSegment(ResultModel):
    text: str
    reading: str | None = None


class InlineAnnotations(ResultModel):
    segments: list[AnnotatedSegment]


type ExplanationResult = BreakdownExplanation | InlineAnnotations


SCHEMA_BY_EXPLANATION_TYPE: dict[
    ExplanationType, type[BreakdownExplanation] | type[InlineAnnotations]
] = {
    ExplanationType.BREAKDOWN_EXPLANATION: BreakdownExplanation,
    ExplanationType.INLINE_ANNOTATIONS: InlineAnnotations,
}
