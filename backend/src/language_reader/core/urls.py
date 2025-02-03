from django.urls import path

from language_reader.core.views.graphql import GraphQLView
from language_reader.core.views.restapi import DocumentListCreateView, TranslateView

urlpatterns = [
    path("translate/", TranslateView.as_view(), name="translate"),
    path("documents/", DocumentListCreateView.as_view(), name="documents"),
    path("graphql/", GraphQLView.as_view(), name="graphql"),
]
