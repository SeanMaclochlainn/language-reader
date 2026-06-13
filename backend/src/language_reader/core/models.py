from typing import Tuple
from uuid import UUID, uuid4

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class LRUser(AbstractUser):
    pass


class DocumentManager(models.Manager["Document"]):
    def get_by_natural_key(self, uuid: UUID) -> "Document":
        return self.get(uuid=uuid)

    def for_user(self, user: LRUser) -> models.QuerySet["Document"]:
        return self.filter(created_by=user)


class Document(models.Model):
    objects = DocumentManager()
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="documents",
    )
    uuid = models.UUIDField(default=uuid4, editable=False, unique=True)
    title = models.CharField(max_length=255)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def natural_key(self) -> Tuple[str, ...]:
        return (str(self.uuid),)

    def __str__(self) -> str:
        return f"{self.title}"


class PromptManager(models.Manager["Prompt"]):
    def get_by_natural_key(self, uuid: UUID) -> "Prompt":
        return self.get(uuid=uuid)


class ExplanationType(models.TextChoices):
    PLAIN_EXPLANATION = "plain_explanation"
    BREAKDOWN_EXPLANATION = "breakdown_explanation"
    FURIGANA_ANNOTATIONS = "furigana_annotations"
    ROMAJI_ANNOTATIONS = "romaji_annotations"


class Prompt(models.Model):
    objects = PromptManager()
    uuid = models.UUIDField(default=uuid4, editable=False, unique=True)
    title = models.CharField(max_length=100)
    text = models.TextField()
    explanation_type = models.CharField(
        max_length=30,
        choices=ExplanationType.choices,
        default=ExplanationType.BREAKDOWN_EXPLANATION,
    )

    def natural_key(self) -> Tuple[str, ...]:
        return (str(self.uuid),)

    def __str__(self) -> str:
        return f"{self.text[:10]}..."


class ExplanationStatus(models.TextChoices):
    GENERATING = "generating"
    COMPLETED = "completed"
    FAILED = "failed"


class Explanation(models.Model):
    uuid = models.UUIDField(default=uuid4, editable=False, unique=True)
    document = models.ForeignKey(Document, on_delete=models.CASCADE)
    content = models.JSONField(blank=True, null=True)
    start_position = models.IntegerField()
    end_position = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    prompt = models.ForeignKey(Prompt, on_delete=models.CASCADE)
    status = models.CharField(
        max_length=20, choices=ExplanationStatus.choices, default=ExplanationStatus.GENERATING
    )
    is_visible = models.BooleanField(default=False)

    def natural_key(self) -> Tuple[str, ...]:
        return (str(self.uuid),)

    def __str__(self) -> str:
        return f"{self.content}"
