from rest_framework.serializers import CharField, Serializer


class TranslationRequestSerializer(Serializer):
    text = CharField(required=True)


class TranslationResponseSerializer(Serializer):
    original = CharField()
    translation = CharField()
