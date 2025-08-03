from django.urls import path

from language_reader.core.views.graphql import GraphQLView
from language_reader.core.views.health import health_check

urlpatterns = [
    path("", health_check, name="health_check"),
    path("graphql/", GraphQLView.as_view(), name="graphql"),
]
