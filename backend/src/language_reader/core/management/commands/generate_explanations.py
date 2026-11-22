from collections.abc import Iterator
from typing import Any
from uuid import UUID

from django.core.management.base import BaseCommand, CommandParser

from language_reader.core.models import Document, Explanation, Prompt
from language_reader.core.tasks import populate_explanation


def sentence_ranges(content: str) -> Iterator[tuple[int, int]]:
    start = 0
    for index, character in enumerate(content):
        if character not in "。！？.!?\n":
            continue
        end = index if character == "\n" else index + 1
        if content[start:end].strip():
            yield start, end
        start = index + 1
    if content[start:].strip():
        yield start, len(content)


class Command(BaseCommand):
    help = "Generate missing explanations for every sentence and prompt."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("document_uuid", type=UUID)

    def handle(self, *args: Any, **options: Any) -> None:
        document = Document.objects.get(uuid=options["document_uuid"])

        prompts = Prompt.objects.all()
        for start, end in sentence_ranges(document.content):
            for prompt in prompts:
                if Explanation.objects.filter(
                    document=document, start_offset=start, end_offset=end, prompt=prompt
                ).exists():
                    continue
                self.stdout.write(f'Generating "{prompt.title}" for [{start}:{end}]')
                explanation = Explanation.objects.create(
                    document=document, start_offset=start, end_offset=end, prompt=prompt
                )
                populate_explanation(explanation.uuid)
