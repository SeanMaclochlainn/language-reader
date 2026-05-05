from pathlib import Path

from django.http import StreamingHttpResponse
from django.test import Client, override_settings


@override_settings(DEBUG=False)
def test_favicon_serves_built_svg_asset(tmp_path: Path) -> None:
    """When the production favicon is requested, it returns the built SVG asset."""
    (tmp_path / "dist").mkdir()
    (tmp_path / "dist" / "favicon.svg").write_text("<svg></svg>")
    (tmp_path / "dist" / "index.html").write_text("<!doctype html><title>SPA</title>")

    with override_settings(FRONTEND_DIR=tmp_path):
        response = Client().get("/favicon.svg")

    assert response.status_code == 200
    assert response.headers["Content-Type"] == "image/svg+xml"
    assert isinstance(response, StreamingHttpResponse)
    assert b"".join(response.streaming_content) == b"<svg></svg>"
