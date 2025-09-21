from django.urls import path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from language_reader.core.views.graphql import GraphQLView
from language_reader.core.views.health import health_check

urlpatterns = [
    path("", health_check, name="health_check"),
    path("graphql/", GraphQLView.as_view(), name="graphql"),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]
