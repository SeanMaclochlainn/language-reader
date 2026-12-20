from django.test import Client


def test_robots_txt_allows_crawling(client: Client) -> None:
    """When a crawler requests robots.txt, it receives a plain-text allow-all policy."""
    response = client.get("/robots.txt")

    assert response.status_code == 200
    assert response.headers["Content-Type"].split(";")[0] == "text/plain"
    assert response.content == b"User-agent: *\nDisallow:\n"
