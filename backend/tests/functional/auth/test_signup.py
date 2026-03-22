import json
from uuid import UUID

from django.test import Client

from language_reader.core.models import LRUser as User


def test_signup_creates_user_with_generated_uuid_username(db: None) -> None:
    """When signup creates a user without a username, then the adapter fills in a UUID username."""
    response = Client().post(
        "/api/_allauth/browser/v1/auth/signup",
        data=json.dumps({"email": "reader@example.com", "password": "Password123!"}),
        content_type="application/json",
    )

    assert response.status_code == 200
    UUID(User.objects.get(email="reader@example.com").username)
