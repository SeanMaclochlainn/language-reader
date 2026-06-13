from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor


def delete_existing_explanations(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    Explanation = apps.get_model("reader_core", "Explanation")
    Explanation.objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0009_split_annotation_explanation_types"),
    ]

    operations = [
        migrations.RunPython(
            delete_existing_explanations,
            reverse_code=migrations.RunPython.noop,
        ),
    ]
