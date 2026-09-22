from django.apps.registry import Apps
from django.db import migrations, models
from django.db.backends.base.schema import BaseDatabaseSchemaEditor


def use_zero_based_offsets(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    Explanation = apps.get_model("reader_core", "Explanation")
    Explanation.objects.update(start_offset=models.F("start_offset") - 1)


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0010_delete_existing_explanations"),
    ]

    operations = [
        migrations.RenameField(
            model_name="explanation",
            old_name="start_position",
            new_name="start_offset",
        ),
        migrations.RenameField(
            model_name="explanation",
            old_name="end_position",
            new_name="end_offset",
        ),
        migrations.RunPython(use_zero_based_offsets),
    ]
