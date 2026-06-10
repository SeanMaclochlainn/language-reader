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


class RubyAnnotation(ResultModel):
    text: str = Field(
        description="Exact input substring to annotate. Do not include surrounding text.",
    )
    reading: str = Field(
        description="Kana reading for the text.",
    )


class RubyAnnotationExplanation(ResultModel):
    annotations: list[RubyAnnotation] = Field(
        description="Ordered furigana annotations. Do not include unannotated text.",
    )


class PlainExplanation(ResultModel):
    translation: str
    note: str | None = None


type ExplanationResult = BreakdownExplanation | RubyAnnotationExplanation | PlainExplanation


SCHEMA_BY_EXPLANATION_TYPE: dict[
    ExplanationType,
    type[BreakdownExplanation] | type[RubyAnnotationExplanation] | type[PlainExplanation],
] = {
    ExplanationType.PLAIN_EXPLANATION: PlainExplanation,
    ExplanationType.BREAKDOWN_EXPLANATION: BreakdownExplanation,
    ExplanationType.INLINE_ANNOTATIONS: RubyAnnotationExplanation,
}
