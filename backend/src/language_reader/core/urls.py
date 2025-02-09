from django.urls import path

from language_reader.core.views.graphql import GraphQLView

urlpatterns = [
    path("graphql/", GraphQLView.as_view(), name="graphql"),
]
