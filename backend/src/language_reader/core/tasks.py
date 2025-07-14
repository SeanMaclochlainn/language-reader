from uuid import UUID

from celery import shared_task

from language_reader.core.explainer import OpenAIExplainer
from language_reader.core.models import Explanation, ExplanationStatus


@shared_task
def populate_explanation(explanation_uuid: UUID) -> None:
    explanation = Explanation.objects.get(uuid=explanation_uuid)
    explanation.content = OpenAIExplainer().explain(
        explanation.document.content[explanation.start_position - 1 : explanation.end_position],
        explanation.prompt.text,
    )
    explanation.status = ExplanationStatus.COMPLETED
    explanation.save()
