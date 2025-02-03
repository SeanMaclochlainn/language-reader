from typing import Any

from rest_framework.generics import ListCreateAPIView
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from language_reader.core.models import Document
from language_reader.core.serializers import (
    DocumentSerializer,
    TranslationRequestSerializer,
    TranslationResponseSerializer,
)
from language_reader.core.translator import OpenAITranslator


class TranslateView(APIView):
    def post(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        serializer = TranslationRequestSerializer(data=request.data)
        assert serializer.is_valid(), "Invalid translation input data"
        text = serializer.validated_data["text"]
        response_serializer = TranslationResponseSerializer(
            data={
                "original": text,
                "translation": OpenAITranslator().translate(text),
            }
        )
        assert response_serializer.is_valid(), "Invalid translation response data"
        return Response(response_serializer.data)


class DocumentListCreateView(ListCreateAPIView):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
