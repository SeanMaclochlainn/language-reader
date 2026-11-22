from language_reader.core.models import LRUser as User
from language_reader.core.models import Prompt
from tests.graphql_helpers import execute_graphql


def test_prompts_endpoint(db: None, user: User) -> None:
    """When we call the prompts endpoint, a paginated list of prompts should be returned."""
    sample_prompt = Prompt.objects.create(
        title="Sample",
        position=2,
        text="Sample prompt",
        explanation_type="breakdown_explanation",
    )
    furigana_prompt = Prompt.objects.create(
        title="Furigana",
        position=0,
        text="Furigana prompt",
        explanation_type="furigana_annotations",
    )
    romaji_prompt = Prompt.objects.create(
        title="Romaji",
        position=1,
        text="Romaji prompt",
        explanation_type="romaji_annotations",
    )

    query = """
    {
      prompts{
        items{
          id
          text
          explanationType
        }
      }
    }
    """
    res = execute_graphql(query, user=user)
    assert res.data
    assert res.data["prompts"]["items"] == [
        {
            "id": str(furigana_prompt.uuid),
            "text": "Furigana prompt",
            "explanationType": "FURIGANA_ANNOTATIONS",
        },
        {
            "id": str(romaji_prompt.uuid),
            "text": "Romaji prompt",
            "explanationType": "ROMAJI_ANNOTATIONS",
        },
        {
            "id": str(sample_prompt.uuid),
            "text": "Sample prompt",
            "explanationType": "BREAKDOWN_EXPLANATION",
        },
    ]
