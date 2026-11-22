import json
from pathlib import Path
from typing import Any

from django.core.management.base import BaseCommand
from django.db import transaction

from language_reader.core.models import Prompt


class Command(BaseCommand):
    help = "Syncs prompt configuration"

    def handle(self, *args: Any, **options: Any) -> None:
        with transaction.atomic():
            for prompt_definition in json.loads(
                (Path(__file__).resolve().parent.parent.parent / "prompts.json").read_text(
                    encoding="utf-8"
                )
            ):
                Prompt.objects.update_or_create(
                    uuid=prompt_definition["uuid"],
                    defaults={
                        "title": prompt_definition["title"],
                        "position": prompt_definition["position"],
                        "text": prompt_definition["text"],
                        "explanation_type": prompt_definition["explanation_type"],
                    },
                )

        self.stdout.write(self.style.SUCCESS("Synced prompts"))
