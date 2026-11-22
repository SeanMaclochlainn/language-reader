import pytest
from django.core.management import call_command
from pytest_mock import MockerFixture

from language_reader.core.explanation_schemas import PlainExplanation
from language_reader.core.management.commands.generate_explanations import (
    sentence_ranges,
)
from language_reader.core.models import (
    Document,
    Explanation,
    ExplanationStatus,
    ExplanationType,
    LRUser,
    Prompt,
)


@pytest.mark.parametrize(
    ("content", "expected"),
    [
        (
            "猫。犬！鳥？Yes.No!Why?\n最後",
            [(0, 2), (2, 4), (4, 6), (6, 10), (10, 13), (13, 17), (18, 20)],
        ),
        ("\n😀猫。\n\n 犬\n", [(1, 4), (6, 8)]),
        ("\n \n", []),
        ("", []),
        ("猫！？", [(0, 2), (2, 3)]),
    ],
)
def test_sentence_ranges(content: str, expected: list[tuple[int, int]]) -> None:
    """When text is parsed, the expected sentence ranges are returned."""
    assert list(sentence_ranges(content)) == expected


@pytest.fixture
def mock_explainer(mocker: MockerFixture) -> None:
    get_explainer = mocker.patch("language_reader.core.tasks.get_explainer")
    get_explainer.return_value.explain.return_value = PlainExplanation(translation="Example")


@pytest.fixture
def prompts(db: None) -> list[Prompt]:
    second_prompt = Prompt.objects.create(
        title="Second",
        text="Second prompt",
        position=1,
        explanation_type=ExplanationType.PLAIN_EXPLANATION,
    )
    first_prompt = Prompt.objects.create(
        title="First",
        text="First prompt",
        position=0,
        explanation_type=ExplanationType.PLAIN_EXPLANATION,
    )
    return [first_prompt, second_prompt]


def test_generates_explanations_for_each_sentence_and_prompt(
    prompts: list[Prompt], mock_explainer: None
) -> None:
    """When generation runs, each sentence gets an explanation for each prompt."""
    document = Document.objects.create(
        created_by=LRUser.objects.create_user(username="reader"),
        title="Example",
        content="😀猫。\n 犬！末尾",
    )

    call_command("generate_explanations", str(document.uuid))

    assert list(
        Explanation.objects.order_by("start_offset", "prompt__position").values_list(
            "start_offset", "end_offset", "prompt_id"
        )
    ) == [(start, end, prompt.pk) for start, end in [(0, 3), (4, 7), (7, 9)] for prompt in prompts]


def test_generates_only_missing_explanations(prompts: list[Prompt], mock_explainer: None) -> None:
    """When a sentence has one explanation, only the missing explanation is added."""
    document = Document.objects.create(
        created_by=LRUser.objects.create_user(username="reader"),
        title="Example",
        content="😀猫。",
    )
    existing = Explanation.objects.create(
        document=document,
        prompt=prompts[0],
        start_offset=0,
        end_offset=3,
        status=ExplanationStatus.COMPLETED,
        content={"translation": "Original", "note": None},
    )

    call_command("generate_explanations", str(document.uuid))

    assert list(
        Explanation.objects.order_by("prompt__position").values_list("prompt_id", flat=True)
    ) == [prompt.pk for prompt in prompts]
    assert Explanation.objects.get(pk=existing.pk).content == existing.content
