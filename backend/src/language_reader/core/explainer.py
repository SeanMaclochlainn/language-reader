from abc import ABC, abstractmethod
from html import unescape
from typing import Final

import nh3
from inscriptis import get_text
from inscriptis.css_profiles import STRICT_CSS_PROFILE
from inscriptis.html_properties import Display
from inscriptis.model.config import ParserConfig
from inscriptis.model.html_element import HtmlElement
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

MODEL: Final = "gpt-5.6-sol"

_CLEANER: Final = nh3.Cleaner(tags=nh3.ALLOWED_TAGS - {"img"})
_TEXT_ONLY: Final = nh3.Cleaner(tags=set())
_PREVIEW_CONFIG: Final = ParserConfig(
    css={
        **STRICT_CSS_PROFILE,
        "rt": HtmlElement(display=Display.none),
        "rp": HtmlElement(display=Display.none),
    }
)


def sanitize_answer_html(answer: str) -> str | None:
    cleaned = _CLEANER.clean(answer)
    return cleaned if unescape(_TEXT_ONLY.clean(cleaned)).strip() else None


def answer_preview(answer: str) -> str | None:
    if (cleaned := sanitize_answer_html(answer)) is None:
        return None
    text = " ".join(get_text(cleaned, _PREVIEW_CONFIG).split())
    return (text[:159].rstrip() + "…" if len(text) > 160 else text) or None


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
            model=MODEL,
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
