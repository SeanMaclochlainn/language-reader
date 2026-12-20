import pytest
from django.test import Client
from django.urls import reverse


@pytest.mark.django_db
def test_admin_login_is_unavailable(client: Client) -> None:
    """When a visitor requests the Django sign-in page, it is not served."""
    assert client.get(reverse("admin:login")).status_code == 404
