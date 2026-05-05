from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0005_structured_explanation_content"),
    ]

    operations = [
        migrations.AlterField(
            model_name="prompt",
            name="explanation_type",
            field=models.CharField(
                choices=[
                    ("plain_explanation", "Plain Explanation"),
                    ("breakdown_explanation", "Breakdown Explanation"),
                    ("inline_annotations", "Inline Annotations"),
                ],
                default="breakdown_explanation",
                max_length=30,
            ),
        ),
    ]
