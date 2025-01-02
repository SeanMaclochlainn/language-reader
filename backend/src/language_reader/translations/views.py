from typing import Any

from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from language_reader.translations.serializers import (
    TranslationRequestSerializer,
    TranslationResponseSerializer,
)
from language_reader.translations.translator import OpenAITranslator


class TranslateAPIView(APIView):
    def post(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        serializer = TranslationRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=400)
        text = serializer.validated_data["text"]
        response_serializer = TranslationResponseSerializer(
            data={
                "original": text,
                "translation": OpenAITranslator().translate(text),
            }
        )
        assert response_serializer.is_valid()
        return Response(response_serializer.data)
