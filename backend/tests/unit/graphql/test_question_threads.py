from typing import Any

import pytest
from django.test import override_settings
from pytest_mock import MockerFixture

from language_reader.core.models import (
    Document,
    LRUser,
    QuestionThread,
    QuestionTurnStatus,
)
from tests.graphql_helpers import execute_graphql


def start_thread(user: LRUser, document: Document, start: int, end: int) -> Any:
    return execute_graphql(
        f"""
        mutation {{
          startQuestionThread(documentId: "{document.uuid}", startOffset: {start},
                              endOffset: {end}, question: "First question?")
        }}
        """,
        user=user,
    )


@pytest.mark.parametrize(("start", "end"), [(-1, 3), (2, 2), (3, 2), (0, 4)])
def test_invalid_selection(user: LRUser, start: int, end: int) -> None:
    """When the offsets describe an invalid range, no thread is saved."""
    document = Document.objects.create(created_by=user, content="猫🐈犬")

    result = start_thread(user, document, start, end)

    assert result.errors
    assert not document.questionthread_set.exists()


def test_cannot_read_thread_on_another_users_document(user: LRUser) -> None:
    """When a reader does not own the document, they cannot read its thread."""
    stranger = LRUser.objects.create_user(username="stranger")
    thread = QuestionThread.objects.create(
        document=Document.objects.create(created_by=user, content="猫🐈犬"),
        start_offset=0,
        end_offset=3,
    )

    result = execute_graphql(f'{{ questionThread(id: "{thread.uuid}") {{ id }} }}', user=stranger)

    assert result.data == {"questionThread": None}
    assert result.errors


def test_cannot_modify_threads_on_another_users_document(user: LRUser) -> None:
    """When a reader does not own the document, they cannot create or modify its threads."""
    stranger = LRUser.objects.create_user(username="stranger")
    document = Document.objects.create(created_by=user, content="猫🐈犬")
    thread = document.questionthread_set.create(start_offset=0, end_offset=3)
    thread.questionturn_set.create(
        position=1,
        question="Private question?",
        answer="It's a cat.",
        status=QuestionTurnStatus.COMPLETED,
    )

    assert start_thread(stranger, document, 0, 3).errors
    assert execute_graphql(
        f'mutation {{ appendQuestionTurn(id: "{thread.uuid}", question: "Another question?") }}',
        user=stranger,
    ).errors
    result = execute_graphql(
        f'mutation {{ deleteQuestionThread(id: "{thread.uuid}") }}', user=stranger
    )
    assert result.data == {"deleteQuestionThread": False}


def test_question_thread_returns_cleaned_saved_html(user: LRUser) -> None:
    """When a saved answer contains unsupported markup, return only the cleaned answer."""
    thread = QuestionThread.objects.create(
        document=Document.objects.create(created_by=user, content="猫"),
        start_offset=0,
        end_offset=1,
    )
    thread.questionturn_set.create(
        position=1,
        question="What is this?",
        answer='<p class="example">Cat.<img src="https://example.invalid/cat.png"></p>',
        status=QuestionTurnStatus.COMPLETED,
    )

    result = execute_graphql(
        f'{{ questionThread(id: "{thread.uuid}") {{ turns {{ answerHtml }} }} }}', user=user
    )

    assert result.data == {"questionThread": {"turns": [{"answerHtml": "<p>Cat.</p>"}]}}


def test_unusable_answer_is_reported_as_failed(user: LRUser) -> None:
    """When generation produces no usable answer, the turn reports failure."""
    thread = QuestionThread.objects.create(
        document=Document.objects.create(created_by=user, content="猫"),
        start_offset=0,
        end_offset=1,
    )
    thread.questionturn_set.create(
        position=1, question="What is this?", status=QuestionTurnStatus.UNUSABLE_ANSWER
    )

    assert (
        execute_graphql(
            f"""
        {{
            questionThread(id: "{thread.uuid}") {{
                turns {{ status }}
            }}
            document(id: "{thread.document.uuid}") {{
                questionThreads {{ firstTurnStatus }}
            }}
        }}
        """,
            user=user,
        ).data
        == {
            "questionThread": {"turns": [{"status": "FAILED"}]},
            "document": {"questionThreads": [{"firstTurnStatus": "FAILED"}]},
        }
    )


def test_cannot_append_while_a_turn_is_generating(user: LRUser) -> None:
    """When an answer is generating, a follow-up is rejected without creating a turn."""
    thread = QuestionThread.objects.create(
        document=Document.objects.create(created_by=user, content="猫"),
        start_offset=0,
        end_offset=1,
    )
    thread.questionturn_set.create(position=1, question="What is this?")

    result = execute_graphql(
        f'mutation {{ appendQuestionTurn(id: "{thread.uuid}", question: "Why?") }}',
        user=user,
    )

    assert result.errors
    assert thread.questionturn_set.count() == 1


@pytest.mark.parametrize("status", [QuestionTurnStatus.FAILED, QuestionTurnStatus.UNUSABLE_ANSWER])
@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
def test_retry_completes_turn(
    user: LRUser,
    mocker: MockerFixture,
    django_capture_on_commit_callbacks: Any,
    status: QuestionTurnStatus,
) -> None:
    """When a turn is retried, save the answer on the existing turn."""
    thread = QuestionThread.objects.create(
        document=Document.objects.create(created_by=user, content="猫犬"),
        start_offset=0,
        end_offset=2,
    )
    turn = thread.questionturn_set.create(position=1, question="What is this?", status=status)
    create_response = mocker.patch(
        "language_reader.core.tasks.OpenAI"
    ).return_value.responses.create
    create_response.return_value.output_text = "<p>It names a cat and a dog.</p>"

    with django_capture_on_commit_callbacks(execute=True):
        execute_graphql(
            f'mutation {{ retryQuestionTurn(id: "{thread.uuid}", turnId: "{turn.uuid}") }}',
            user=user,
        )

    turn.refresh_from_db()
    assert (turn.status, turn.answer) == (
        QuestionTurnStatus.COMPLETED,
        "<p>It names a cat and a dog.</p>",
    )
