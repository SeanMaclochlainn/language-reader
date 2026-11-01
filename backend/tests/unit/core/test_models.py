from allauth.account.signals import user_signed_up
from django.test import RequestFactory

from language_reader.core.models import LRUser


def test_signup_event_adds_sample_to_users_library(db: None) -> None:
    """When allauth emits a signup event, the user receives one sample document."""
    user = LRUser.objects.create_user(username="new-reader")
    assert not user.documents.exists()

    user_signed_up.send(sender=LRUser, request=RequestFactory().get("/"), user=user)

    sample = user.documents.get()

    assert sample.title == "Sample: The Tortoise and the Hare"
    assert "ある日、うさぎがかめを笑いました。" in sample.content
