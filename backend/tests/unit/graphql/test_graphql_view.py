import json

from django.test import Client
from pytest_django.fixtures import SettingsWrapper

from language_reader.core.models import LRUser


def test_graphql_view_masks_errors_in_production(
    db: None, user: LRUser, settings: SettingsWrapper
) -> None:
    """When a GraphQL query fails in production then the HTTP response should mask the error details."""
    settings.DEBUG = False
    client = Client()
    client.force_login(user)

    response = client.post(
        "/api/graphql/",
        data=json.dumps(
            {
                "query": (
                    """
                {
                  document(id: "not-a-uuid") {
                    id
                  }
                }
                """
                )
            }
        ),
        content_type="application/json",
    )

    assert response.status_code == 200
    assert response.json() == {
        "data": None,
        "errors": [
            {
                "message": "Internal error",
                "locations": [{"line": 3, "column": 19}],
                "path": ["document"],
            }
        ],
    }
