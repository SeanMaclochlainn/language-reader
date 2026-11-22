from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor

PROMPT_ORDER = [
    "5f8bc1d0-985d-4563-9714-64759f06778d",  # Add romaji
    "a72eb596-4e66-46f5-89fd-e61b543c3405",  # Add furigana
    "09344a25-9bc2-4c14-914b-4bc54cfca2b5",  # Translate
    "21281dcd-6625-4a5e-b034-04610675d484",  # Break down words
]


def reorder_prompts(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    Prompt = apps.get_model("reader_core", "Prompt")
    prompts = Prompt.objects.using(schema_editor.connection.alias)
    for position, uuid in enumerate(PROMPT_ORDER):
        prompts.filter(uuid=uuid).update(position=position)


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0012_alter_prompt_options_prompt_position"),
    ]

    operations = [
        migrations.RunPython(reorder_prompts, reverse_code=migrations.RunPython.noop),
    ]
