import pytest
from django.test import override_settings
from graphql import graphql_sync
from pytest_mock import MockerFixture

from language_reader.core.explainer import Explainer
from language_reader.core.models import Document, Explanation, Prompt
from language_reader.core.views.graphql import generate_schema


class MockExplainer(Explainer):
    def explain(self, text: str, prompt: str) -> str:
        if text == "こんにちは" and prompt == "convert to english":
            return "Hello"
        raise ValueError()


@pytest.fixture
def mock_explainer(mocker: MockerFixture) -> None:
    mocker.patch("language_reader.core.tasks.OpenAIExplainer", MockExplainer)


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_explain_selection(db: None, mock_explainer: None) -> None:
    """When we explain a selection in a document, the explanation should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='こんにちは、あめですね').uuid}",
      startPosition: 1,
      endPosition: 5,
      promptId: "{Prompt.objects.create(text="convert to english").uuid}")
    }}
    """
    graphql_sync(generate_schema(), mutation)

    assert {
        (e.content, e.start_position, e.end_position, e.prompt.text)
        for e in Explanation.objects.all()
    } == {("Hello", 1, 5, "convert to english")}


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_delete_explanation(db: None, mock_explainer: None) -> None:
    """When we have an explanation, we should be able to delete it."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは、あめですね"),
        content="hello",
        start_position=1,
        end_position=6,
        prompt=Prompt.objects.create(text="convert to english"),
    )
    mutation = f"""
    mutation {{
      deleteExplanation(id: "{explanation.uuid}")
    }}
    """

    graphql_sync(generate_schema(), mutation)

    assert Explanation.objects.count() == 0
