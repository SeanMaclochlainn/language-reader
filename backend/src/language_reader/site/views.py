from django.conf import settings
from django.http import FileResponse, HttpRequest, HttpResponse
from django.views.decorators.csrf import ensure_csrf_cookie


def favicon_view(request: HttpRequest) -> FileResponse:
    return FileResponse(
        (settings.FRONTEND_DIR / "dist" / "favicon.svg").open("rb"),
        content_type="image/svg+xml",
    )


@ensure_csrf_cookie
def spa_view(request: HttpRequest) -> HttpResponse:
    if settings.DEBUG:
        html = f"""<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Language Reader</title>
    <script type="module">
      import RefreshRuntime from "{settings.FRONTEND_ORIGIN}/@react-refresh"
      RefreshRuntime.injectIntoGlobalHook(window)
      window.$RefreshReg$ = () => {{}}
      window.$RefreshSig$ = () => (type) => type
      window.__vite_plugin_react_preamble_installed__ = true
    </script>
    <script type="module" src="{settings.FRONTEND_ORIGIN}/@vite/client"></script>
    <script type="module" src="{settings.FRONTEND_ORIGIN}/src/main.tsx"></script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>"""
        return HttpResponse(html, content_type="text/html")

    return HttpResponse(
        (settings.FRONTEND_DIR / "dist" / "index.html").read_text(), content_type="text/html"
    )
