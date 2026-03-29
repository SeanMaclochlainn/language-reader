import pytest

from language_reader.core.models import LRUser as User


@pytest.fixture
def user(db: None) -> User:
    return User.objects.create_user(username="owner@example.com", email="owner@example.com")
