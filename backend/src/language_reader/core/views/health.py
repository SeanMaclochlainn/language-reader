from django.http import HttpRequest, JsonResponse


def health_check(request: HttpRequest) -> JsonResponse:
    """Simple health check endpoint for AWS ELB."""
    return JsonResponse({"status": "healthy"})
