from uuid import UUID

from allauth.socialaccount.adapter import get_adapter as get_socialaccount_adapter
from allauth.socialaccount.models import SocialAccount, SocialLogin
from django.contrib.sessions.middleware import SessionMiddleware
from django.http import HttpResponse
from django.test import RequestFactory

from language_reader.core.models import LRUser as User


def test_social_signup_creates_user_with_generated_uuid_username(db: None) -> None:
    """When a social signup saves a user without a username, then the account adapter fills in a UUID username."""
    request = RequestFactory().get("/")
    SessionMiddleware(lambda request: HttpResponse()).process_request(request)

    get_socialaccount_adapter().save_user(
        request,
        SocialLogin(
            user=User(email="reader@example.com"),
            account=SocialAccount(provider="google", uid="google-user-123"),
        ),
        form=None,
    )

    UUID(User.objects.get(email="reader@example.com").username)
