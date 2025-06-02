from graphql import graphql_sync

from language_reader.core.models import Prompt
from language_reader.core.views.graphql import generate_schema


def test_prompts_endpoint(db: None) -> None:
    """When we call the prompts endpoint a paginated list of prompts should be returned"""
    sample_prompt = Prompt.objects.create(text="Sample prompt")
    another_prompt = Prompt.objects.create(text="Another prompt")

    query = """
    {
      prompts{
        items{
          id
          text
        }
      }
    }
    """
    res = graphql_sync(generate_schema(), query)
    assert res.data
    assert all(
        [
            p in res.data["prompts"]["items"]
            for p in [
                {"id": f"{sample_prompt.uuid}", "text": "Sample prompt"},
                {"id": f"{another_prompt.uuid}", "text": "Another prompt"},
            ]
        ]
    )
