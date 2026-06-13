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


class FuriganaAnnotation(ResultModel):
    text: str = Field(
        description="Exact input substring to annotate.",
    )
    reading: str = Field(
        description="Kana reading for the text.",
    )


class FuriganaAnnotationExplanation(ResultModel):
    annotations: list[FuriganaAnnotation] = Field(
        description="Ordered furigana annotations.",
    )


class RomajiAnnotation(ResultModel):
    text: str = Field(
        description="Exact input substring to annotate.",
    )
    reading: str


class RomajiAnnotationExplanation(ResultModel):
    annotations: list[RomajiAnnotation] = Field(
        description="Ordered romaji annotations.",
    )


class PlainExplanation(ResultModel):
    translation: str
    note: str | None = None


type ExplanationResult = (
    BreakdownExplanation
    | FuriganaAnnotationExplanation
    | RomajiAnnotationExplanation
    | PlainExplanation
)


SCHEMA_BY_EXPLANATION_TYPE: dict[
    ExplanationType,
    type[BreakdownExplanation]
    | type[FuriganaAnnotationExplanation]
    | type[RomajiAnnotationExplanation]
    | type[PlainExplanation],
] = {
    ExplanationType.PLAIN_EXPLANATION: PlainExplanation,
    ExplanationType.BREAKDOWN_EXPLANATION: BreakdownExplanation,
    ExplanationType.FURIGANA_ANNOTATIONS: FuriganaAnnotationExplanation,
    ExplanationType.ROMAJI_ANNOTATIONS: RomajiAnnotationExplanation,
}
