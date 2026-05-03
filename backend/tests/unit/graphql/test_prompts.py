from language_reader.core.models import LRUser as User
from language_reader.core.models import Prompt
from tests.graphql_helpers import execute_graphql


def test_prompts_endpoint(db: None, user: User) -> None:
    """When we call the prompts endpoint, a paginated list of prompts should be returned."""
    sample_prompt = Prompt.objects.create(
        title="Sample",
        text="Sample prompt",
        explanation_type="breakdown_explanation",
    )
    another_prompt = Prompt.objects.create(
        title="Another",
        text="Another prompt",
        explanation_type="inline_annotations",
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
    assert all(
        [
            p in res.data["prompts"]["items"]
            for p in [
                {
                    "id": f"{sample_prompt.uuid}",
                    "text": "Sample prompt",
                    "explanationType": "BREAKDOWN_EXPLANATION",
                },
                {
                    "id": f"{another_prompt.uuid}",
                    "text": "Another prompt",
                    "explanationType": "INLINE_ANNOTATIONS",
                },
            ]
        ]
    )
