from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor


def delete_inline_annotation_explanations(
    apps: Apps, schema_editor: BaseDatabaseSchemaEditor
) -> None:
    Explanation = apps.get_model("reader_core", "Explanation")
    Explanation.objects.filter(prompt__explanation_type="inline_annotations").delete()


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0007_explanation_is_visible"),
    ]

    operations = [
        migrations.RunPython(
            delete_inline_annotation_explanations,
            reverse_code=migrations.RunPython.noop,
        ),
    ]
