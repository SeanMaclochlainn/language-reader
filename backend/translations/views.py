from typing import Any

from openai import OpenAI
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from translations.serializers import (
    TranslationRequestSerializer,
    TranslationResponseSerializer,
)


class TranslateAPIView(APIView):
    def post(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        serializer = TranslationRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=400)
        text = serializer.validated_data["text"]
        client = OpenAI()
        chat_response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": """Translate this as if I am an english speaker beginning to learn
                    japanese. Break down each word""",
                },
                {"role": "user", "content": text},
            ],
        )
        translation = chat_response.choices[0].message.content
        response_serializer = TranslationResponseSerializer(
            data={"original": text, "translation": translation}
        )
        assert response_serializer.is_valid()
        return Response(response_serializer.data)
