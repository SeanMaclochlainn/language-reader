from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0008_delete_inline_annotation_explanations"),
    ]

    operations = [
        migrations.AlterField(
            model_name="prompt",
            name="explanation_type",
            field=models.CharField(
                choices=[
                    ("plain_explanation", "Plain Explanation"),
                    ("breakdown_explanation", "Breakdown Explanation"),
                    ("furigana_annotations", "Furigana Annotations"),
                    ("romaji_annotations", "Romaji Annotations"),
                ],
                default="breakdown_explanation",
                max_length=30,
            ),
        ),
    ]
