import logging
from uuid import UUID

from celery import shared_task
from django.conf import settings
from django.utils.module_loading import import_string

from language_reader.core.explainer import Explainer
from language_reader.core.explanation_schemas import (
    FuriganaAnnotationExplanation,
    RomajiAnnotationExplanation,
)
from language_reader.core.models import (
    Explanation,
    ExplanationStatus,
    ExplanationType,
)

logger = logging.getLogger(__name__)


def get_explainer() -> Explainer:
    return import_string(settings.EXPLAINER_CLASS)()


@shared_task
def populate_explanation(explanation_uuid: UUID) -> None:
    explanation = Explanation.objects.get(uuid=explanation_uuid)
    try:
        source_text = explanation.document.content[
            explanation.start_position - 1 : explanation.end_position
        ]
        result = get_explainer().explain(
            source_text,
            explanation.prompt.text,
            ExplanationType(explanation.prompt.explanation_type),
        )
        if isinstance(result, FuriganaAnnotationExplanation | RomajiAnnotationExplanation):
            cursor = 0
            for annotation in result.annotations:
                if (start := source_text.find(annotation.text, cursor)) == -1:
                    raise ValueError(
                        f"Annotation text not found after prior annotations: {annotation.text}"
                    )
                cursor = start + len(annotation.text)
        explanation.content = result.model_dump(mode="json")
        explanation.status = ExplanationStatus.COMPLETED
    except Exception:
        logger.exception(f"Error processing explanation {explanation_uuid}")
        explanation.status = ExplanationStatus.FAILED
        explanation.save()
        raise
    explanation.save()
