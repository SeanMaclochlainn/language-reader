from django.urls import include, path

from language_reader.core.views.graphql import GraphQLView
from language_reader.core.views.health import health_check

urlpatterns = [
    path("", health_check, name="health_check"),
    path("graphql/", GraphQLView.as_view(), name="graphql"),
    path("auth/", include("dj_rest_auth.urls")),
    path("auth/registration/", include("dj_rest_auth.registration.urls")),
]
