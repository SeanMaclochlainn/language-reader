import pytest
from django.test import override_settings
from pytest_mock import MockerFixture

from language_reader.core.explainer import Explainer
from language_reader.core.models import Document, Explanation
from language_reader.core.models import LRUser as User
from language_reader.core.models import Prompt
from tests.graphql_helpers import execute_graphql


class MockExplainer(Explainer):
    def explain(self, text: str, prompt: str) -> str:
        if text == "こんにちは" and prompt == "convert to english":
            return "Hello"
        raise ValueError()


@pytest.fixture
def mock_explainer(mocker: MockerFixture) -> None:
    mocker.patch("language_reader.core.tasks.get_explainer", lambda: MockExplainer())


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_explain_selection(db: None, mock_explainer: None, user: User) -> None:
    """When we explain a selection in a document, the explanation should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='こんにちは、あめですね', created_by=user).uuid}",
      startPosition: 1,
      endPosition: 5,
      promptId: "{Prompt.objects.create(text="convert to english").uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert {
        (e.content, e.start_position, e.end_position, e.prompt.text)
        for e in Explanation.objects.all()
    } == {("Hello", 1, 5, "convert to english")}


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_explain_selection_failure_sets_status_to_failed(
    db: None, mock_explainer: None, user: User
) -> None:
    """When explanation generation fails, the status should be set to failed."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content="some text that will fail", created_by=user).uuid}",
      startPosition: 1,
      endPosition: 5,
      promptId: "{Prompt.objects.create(text="unknown prompt").uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().status == "failed"


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_retry_explanation(db: None, mock_explainer: None, user: User) -> None:
    """When we retry a failed explanation, it should be reprocessed."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは", created_by=user),
        start_position=1,
        end_position=5,
        prompt=Prompt.objects.create(text="convert to english"),
        status="failed",
    )
    mutation = f"""
    mutation {{
      retryExplanation(id: "{explanation.uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    explanation.refresh_from_db()
    assert explanation.status == "completed"
    assert explanation.content == "Hello"


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_delete_explanation(db: None, mock_explainer: None, user: User) -> None:
    """When we have an explanation, we should be able to delete it."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは、あめですね", created_by=user),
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

    execute_graphql(mutation, user=user)

    assert Explanation.objects.count() == 0
