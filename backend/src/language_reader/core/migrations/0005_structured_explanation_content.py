from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0004_backfill_document_created_by_and_make_non_null"),
    ]

    operations = [
        migrations.RunSQL("DELETE FROM reader_core_explanation;"),
        migrations.RemoveField(
            model_name="explanation",
            name="content",
        ),
        migrations.AddField(
            model_name="explanation",
            name="content",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="prompt",
            name="explanation_type",
            field=models.CharField(
                choices=[
                    ("breakdown_explanation", "Breakdown Explanation"),
                    ("inline_annotations", "Inline Annotations"),
                ],
                default="breakdown_explanation",
                max_length=30,
            ),
        ),
    ]
