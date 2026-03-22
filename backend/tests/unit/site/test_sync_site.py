from django.contrib.sites.models import Site
from django.core.management import call_command
from django.test import override_settings


@override_settings(
    SITE_ID=1, SITE_DOMAIN="www.languagebreakdown.com", SITE_NAME="Language Breakdown"
)
def test_sync_site_updates_configured_site(db: None) -> None:
    """When sync_site runs, then it updates the configured django.contrib.sites row."""
    assert [(site.domain, site.name) for site in Site.objects.all()] == [
        ("example.com", "example.com"),
    ]

    call_command("sync_site")

    assert [(site.domain, site.name) for site in Site.objects.all()] == [
        ("www.languagebreakdown.com", "Language Breakdown"),
    ]
