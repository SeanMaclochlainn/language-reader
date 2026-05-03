from django.core.management import call_command

from language_reader.core.explanation_schemas import SCHEMA_BY_EXPLANATION_TYPE
from language_reader.core.models import Document, Explanation, ExplanationType
from language_reader.core.models import LRUser as User


def test_sync_fixtures_assigns_documents_to_requested_owner(db: None) -> None:
    """When sync_fixtures runs with owner_email, then fixture documents should be assigned to that user."""
    user = User.objects.create_user(username="owner@example.com", email="owner@example.com")

    call_command("sync_fixtures", owner_email=user.email)

    assert Document.objects.count() == 4
    assert Document.objects.filter(created_by=user).count() == 4


def test_sync_fixtures_loads_valid_fixture_explanations(db: None) -> None:
    """When sync_fixtures runs then fixture explanations should match their prompt result schemas."""
    call_command("sync_fixtures")

    for explanation in Explanation.objects.exclude(content=None):
        SCHEMA_BY_EXPLANATION_TYPE[
            ExplanationType(explanation.prompt.explanation_type)
        ].model_validate(explanation.content)
