import pytest
from pytest_django.fixtures import SettingsWrapper
from pytest_mock import MockerFixture

from language_reader.core.explainer import Explainer
from language_reader.core.explanation_schemas import (
    AnnotatedSegment,
    BreakdownExplanation,
    ExplanationEntry,
    ExplanationResult,
    InlineAnnotations,
    PlainExplanation,
)
from language_reader.core.models import Document, Explanation, ExplanationType
from language_reader.core.models import LRUser as User
from language_reader.core.models import Prompt
from tests.graphql_helpers import execute_graphql


class MockExplainer(Explainer):
    def explain(
        self, text: str, prompt: str, explanation_type: ExplanationType
    ) -> ExplanationResult:
        if (
            text == "こんにちは"
            and prompt == "convert to english"
            and explanation_type == ExplanationType.BREAKDOWN_EXPLANATION
        ):
            return BreakdownExplanation(
                entries=[
                    ExplanationEntry(
                        source_text="こんにちは",
                        reading="こんにちは",
                        explanation="A common greeting.",
                    )
                ],
            )
        if (
            text == "昨日は雨でした。"
            and prompt == "add furigana"
            and explanation_type == ExplanationType.INLINE_ANNOTATIONS
        ):
            return InlineAnnotations(
                segments=[
                    AnnotatedSegment(
                        text="昨日",
                        reading="きのう",
                    ),
                    AnnotatedSegment(
                        text="は",
                    ),
                    AnnotatedSegment(
                        text="雨",
                        reading="あめ",
                    ),
                    AnnotatedSegment(
                        text="でした。",
                    ),
                ]
            )
        if (
            text == "元気ですか？"
            and prompt == "plain explanation"
            and explanation_type == ExplanationType.PLAIN_EXPLANATION
        ):
            return PlainExplanation(
                translation="How are you?",
                note=None,
            )
        raise ValueError()


@pytest.fixture
def mock_explainer(mocker: MockerFixture) -> None:
    mocker.patch("language_reader.core.tasks.get_explainer", lambda: MockExplainer())


@pytest.fixture(autouse=True)
def eager_celery(settings: SettingsWrapper) -> None:
    settings.CELERY_TASK_ALWAYS_EAGER = True


def test_explain_selection(db: None, mock_explainer: None, user: User) -> None:
    """When we explain a selection in a document then the breakdown explanation should be persisted as raw content."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='こんにちは、あめですね', created_by=user).uuid}",
      startPosition: 1,
      endPosition: 5,
      promptId: "{Prompt.objects.create(title="Convert", text="convert to english", explanation_type=ExplanationType.BREAKDOWN_EXPLANATION).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().content == {
        "entries": [
            {
                "source_text": "こんにちは",
                "reading": "こんにちは",
                "explanation": "A common greeting.",
            }
        ],
    }


def test_explain_selection_failure_sets_status_to_failed(
    db: None, mock_explainer: None, user: User
) -> None:
    """When explanation generation fails then the status should be set to failed."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content="some text that will fail", created_by=user).uuid}",
      startPosition: 1,
      endPosition: 5,
      promptId: "{Prompt.objects.create(title="Unknown", text="unknown prompt", explanation_type=ExplanationType.BREAKDOWN_EXPLANATION).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().status == "failed"


def test_retry_explanation(db: None, mock_explainer: None, user: User) -> None:
    """When we retry a failed explanation then it should be reprocessed into the raw result format."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは", created_by=user),
        start_position=1,
        end_position=5,
        prompt=Prompt.objects.create(
            title="Convert",
            text="convert to english",
            explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
        ),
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
    assert explanation.content == {
        "entries": [
            {
                "source_text": "こんにちは",
                "reading": "こんにちは",
                "explanation": "A common greeting.",
            }
        ],
    }


def test_explain_selection_persists_inline_annotations(
    db: None, mock_explainer: None, user: User
) -> None:
    """When we explain a selection with an inline-annotations prompt then inline annotation content should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='昨日は雨でした。', created_by=user).uuid}",
      startPosition: 1,
      endPosition: 8,
      promptId: "{Prompt.objects.create(title="Add furigana", text="add furigana", explanation_type=ExplanationType.INLINE_ANNOTATIONS).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().content == {
        "segments": [
            {
                "text": "昨日",
                "reading": "きのう",
            },
            {"text": "は", "reading": None},
            {
                "text": "雨",
                "reading": "あめ",
            },
            {"text": "でした。", "reading": None},
        ],
    }


def test_explain_selection_persists_plain_explanation(
    db: None, mock_explainer: None, user: User
) -> None:
    """When we use a plain prompt, translation-first content should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='元気ですか？', created_by=user).uuid}",
      startPosition: 1,
      endPosition: 6,
      promptId: "{Prompt.objects.create(title="Translate", text="plain explanation", explanation_type=ExplanationType.PLAIN_EXPLANATION).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().content == {
        "translation": "How are you?",
        "note": None,
    }


def test_delete_explanation(db: None, mock_explainer: None, user: User) -> None:
    """When we have an explanation, we should be able to delete it."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは、あめですね", created_by=user),
        content={
            "entries": [
                {
                    "source_text": "こんにちは",
                    "reading": "こんにちは",
                    "explanation": "A common greeting.",
                }
            ],
        },
        start_position=1,
        end_position=6,
        prompt=Prompt.objects.create(
            title="Convert",
            text="convert to english",
            explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
        ),
    )
    mutation = f"""
    mutation {{
      deleteExplanation(id: "{explanation.uuid}")
    }}
    """

    execute_graphql(mutation, user=user)

    assert Explanation.objects.count() == 0
