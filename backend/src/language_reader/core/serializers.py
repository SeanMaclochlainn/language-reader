from rest_framework import serializers
from rest_framework.serializers import CharField, Serializer

from language_reader.core.models import Document


class TranslationRequestSerializer(Serializer):
    text = CharField(required=True)


class TranslationResponseSerializer(Serializer):
    original = CharField()
    translation = CharField()


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = "__all__"
