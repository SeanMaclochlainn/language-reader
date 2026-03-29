from language_reader.core.models import LRUser as User
from language_reader.core.models import Prompt
from tests.graphql_helpers import execute_graphql


def test_prompts_endpoint(db: None, user: User) -> None:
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
    res = execute_graphql(query, user=user)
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
