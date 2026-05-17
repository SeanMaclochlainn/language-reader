from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0006_add_plain_explanation_type"),
    ]

    operations = [
        migrations.AddField(
            model_name="explanation",
            name="is_visible",
            field=models.BooleanField(default=False),
        ),
    ]
