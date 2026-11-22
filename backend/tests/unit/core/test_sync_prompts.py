from django.core.management import call_command

from language_reader.core.models import ExplanationType, Prompt


def test_sync_prompts_updates_existing_prompts_by_uuid(db: None) -> None:
    """When sync_prompts runs, existing prompts should be updated by uuid."""
    prompt = Prompt.objects.create(
        uuid="5f8bc1d0-985d-4563-9714-64759f06778d",
        title="Old romaji",
        position=3,
        text="Old prompt text",
        explanation_type=ExplanationType.ROMAJI_ANNOTATIONS,
    )

    call_command("sync_prompts")

    prompt.refresh_from_db()
    assert prompt.title == "Add romaji"
    assert list(Prompt.objects.values_list("title", "position")) == [
        ("Add romaji", 0),
        ("Add furigana", 1),
        ("Translate", 2),
        ("Break down words", 3),
    ]
    assert (
        prompt.text
        == "Add romaji for all text. Return exact input substrings in order. Do not annotate punctuation or symbols."
    )
