import pytest
from pytest_django.fixtures import Settings
from pytest_mock import MockerFixture

from language_reader.core.explainer import Explainer
from language_reader.core.explanation_schemas import (
    BreakdownExplanation,
    ExplanationEntry,
    ExplanationResult,
    FuriganaAnnotation,
    FuriganaAnnotationExplanation,
    PlainExplanation,
    RomajiAnnotation,
    RomajiAnnotationExplanation,
)
from language_reader.core.models import (
    Document,
    Explanation,
    ExplanationStatus,
    ExplanationType,
)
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
            and explanation_type == ExplanationType.FURIGANA_ANNOTATIONS
        ):
            return FuriganaAnnotationExplanation(
                annotations=[
                    FuriganaAnnotation(
                        text="昨日",
                        reading="きのう",
                    ),
                    FuriganaAnnotation(
                        text="雨",
                        reading="あめ",
                    ),
                ]
            )
        if (
            text == "犬と猫。"
            and prompt == "add invalid furigana"
            and explanation_type == ExplanationType.FURIGANA_ANNOTATIONS
        ):
            return FuriganaAnnotationExplanation(
                annotations=[
                    FuriganaAnnotation(text="犬", reading="い"),
                    FuriganaAnnotation(text="犬", reading="ぬ"),
                ]
            )
        if (
            text == "犬は町へ来ました。"
            and prompt == "add romaji"
            and explanation_type == ExplanationType.ROMAJI_ANNOTATIONS
        ):
            return RomajiAnnotationExplanation(
                annotations=[
                    RomajiAnnotation(
                        text="犬",
                        reading="inu",
                    ),
                    RomajiAnnotation(
                        text="は",
                        reading="wa",
                    ),
                    RomajiAnnotation(
                        text="町",
                        reading="machi",
                    ),
                    RomajiAnnotation(
                        text="へ",
                        reading="e",
                    ),
                    RomajiAnnotation(
                        text="来ました",
                        reading="kimashita",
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
def eager_celery(settings: Settings) -> None:
    settings.CELERY_TASK_ALWAYS_EAGER = True


def test_explain_selection(db: None, mock_explainer: None, user: User) -> None:
    """When we explain a selection, an explanation should be created with generated content."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='こんにちは、あめですね', created_by=user).uuid}",
      startOffset: 0,
      endOffset: 5,
      promptId: "{Prompt.objects.create(position=0, title="Convert", text="convert to english", explanation_type=ExplanationType.BREAKDOWN_EXPLANATION).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert [
        (explanation.content, explanation.is_visible) for explanation in Explanation.objects.all()
    ] == [
        (
            {
                "entries": [
                    {
                        "source_text": "こんにちは",
                        "reading": "こんにちは",
                        "explanation": "A common greeting.",
                    }
                ],
            },
            False,
        )
    ]


def test_explain_selection_failure_sets_status_to_failed(
    db: None, mock_explainer: None, user: User
) -> None:
    """When explanation generation fails then the status should be set to failed."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content="some text that will fail", created_by=user).uuid}",
      startOffset: 0,
      endOffset: 5,
      promptId: "{Prompt.objects.create(position=0, title="Unknown", text="unknown prompt", explanation_type=ExplanationType.BREAKDOWN_EXPLANATION).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().status == "failed"


def test_explain_selection_fails_when_furigana_reuses_a_source_occurrence(
    db: None, mock_explainer: None, user: User
) -> None:
    """When furigana reuses one source occurrence, the explanation should be marked failed."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content="犬と猫。", created_by=user).uuid}",
      startOffset: 0,
      endOffset: 4,
      promptId: "{Prompt.objects.create(position=0, title="Add furigana", text="add invalid furigana", explanation_type=ExplanationType.FURIGANA_ANNOTATIONS).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    explanation = Explanation.objects.get()
    assert explanation.status == ExplanationStatus.FAILED
    assert explanation.content is None


def test_retry_explanation(db: None, mock_explainer: None, user: User) -> None:
    """When we retry a failed explanation then it should be reprocessed into the raw result format."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは", created_by=user),
        start_offset=0,
        end_offset=5,
        prompt=Prompt.objects.create(
            title="Convert",
            text="convert to english",
            explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
            position=0,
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


def test_set_explanation_visibility(db: None, user: User) -> None:
    """When we set explanation visibility, the explanation should remember that display state."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(content="こんにちは", created_by=user),
        content={
            "entries": [
                {
                    "source_text": "こんにちは",
                    "reading": "こんにちは",
                    "explanation": "A common greeting.",
                }
            ],
        },
        start_offset=0,
        end_offset=5,
        prompt=Prompt.objects.create(
            title="Convert",
            text="convert to english",
            explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
            position=0,
        ),
        status="completed",
        is_visible=False,
    )
    mutation = f"""
    mutation {{
      setExplanationVisibility(id: "{explanation.uuid}", isVisible: true) {{
        id
        isVisible
      }}
    }}
    """

    assert (res := execute_graphql(mutation, user=user)).errors is None
    assert res.data == {
        "setExplanationVisibility": {
            "id": str(explanation.uuid),
            "isVisible": True,
        }
    }
    explanation.refresh_from_db()
    assert explanation.is_visible is True


def test_explain_selection_persists_furigana_annotations(
    db: None, mock_explainer: None, user: User
) -> None:
    """When we explain a selection with a furigana prompt, furigana annotations should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='昨日は雨でした。', created_by=user).uuid}",
      startOffset: 0,
      endOffset: 8,
      promptId: "{Prompt.objects.create(position=0, title="Add furigana", text="add furigana", explanation_type=ExplanationType.FURIGANA_ANNOTATIONS).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().content == {
        "annotations": [
            {
                "text": "昨日",
                "reading": "きのう",
            },
            {
                "text": "雨",
                "reading": "あめ",
            },
        ],
    }


def test_explain_selection_persists_romaji_annotations(
    db: None, mock_explainer: None, user: User
) -> None:
    """When we explain a selection with a romaji prompt, romaji annotations should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='犬は町へ来ました。', created_by=user).uuid}",
      startOffset: 0,
      endOffset: 9,
      promptId: "{Prompt.objects.create(position=0, title="Add romaji", text="add romaji", explanation_type=ExplanationType.ROMAJI_ANNOTATIONS).uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Explanation.objects.get().content == {
        "annotations": [
            {
                "text": "犬",
                "reading": "inu",
            },
            {
                "text": "は",
                "reading": "wa",
            },
            {
                "text": "町",
                "reading": "machi",
            },
            {
                "text": "へ",
                "reading": "e",
            },
            {
                "text": "来ました",
                "reading": "kimashita",
            },
        ],
    }


def test_explain_selection_persists_plain_explanation(
    db: None, mock_explainer: None, user: User
) -> None:
    """When we use a plain prompt, translation-first content should be persisted."""
    mutation = f"""
    mutation {{
      explainSelection(documentId: "{Document.objects.create(content='元気ですか？', created_by=user).uuid}",
      startOffset: 0,
      endOffset: 6,
      promptId: "{Prompt.objects.create(position=0, title="Translate", text="plain explanation", explanation_type=ExplanationType.PLAIN_EXPLANATION).uuid}")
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
        start_offset=0,
        end_offset=6,
        prompt=Prompt.objects.create(
            title="Convert",
            text="convert to english",
            explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
            position=0,
        ),
    )
    mutation = f"""
    mutation {{
      deleteExplanation(id: "{explanation.uuid}")
    }}
    """

    execute_graphql(mutation, user=user)

    assert Explanation.objects.count() == 0
