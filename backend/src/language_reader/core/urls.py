from django.urls import path

from language_reader.core.views import DocumentListCreateView, TranslateView

urlpatterns = [
    path("translate/", TranslateView.as_view(), name="translate"),
    path("documents/", DocumentListCreateView.as_view(), name="documents"),
]
