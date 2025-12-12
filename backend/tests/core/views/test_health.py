from django.test import Client


def test_health_check() -> None:
    """The health check endpoint should return a JSON response with status healthy."""
    response = Client().get("/api/")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}
