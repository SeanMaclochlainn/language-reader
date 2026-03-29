import json
from pathlib import Path
from typing import Any

from django.apps import apps
from django.core.management import call_command
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Syncs fixture data"

    def handle(self, *args: Any, **options: Any) -> None:
        fixtures = list((Path(__file__).resolve().parent.parent.parent / "fixtures").iterdir())
        for file_path in fixtures:
            with Path(file_path).open("r", encoding="utf-8") as f:
                for obj in json.load(f):
                    model = apps.get_model(obj["model"])
                    if "uuid" in obj["fields"]:
                        model.objects.filter(uuid=obj["fields"]["uuid"]).delete()
                    elif "username" in obj["fields"]:
                        model.objects.filter(username=obj["fields"]["username"]).delete()
        prompts_fixture = next(f for f in fixtures if f.name == "prompts.json")
        testuser_fixture = next(f for f in fixtures if f.name == "testuser.json")
        call_command("loaddata", prompts_fixture.stem)
        call_command("loaddata", testuser_fixture.stem)
        for file_path in fixtures:
            if file_path.name in ("prompts.json", "testuser.json"):
                continue
            call_command("loaddata", file_path.stem)
