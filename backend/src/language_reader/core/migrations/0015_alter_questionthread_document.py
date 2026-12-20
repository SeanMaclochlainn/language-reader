import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0014_questionthread_questionturn"),
    ]

    operations = [
        migrations.AlterModelOptions(
            name="questionthread",
            options={},
        ),
        migrations.AlterField(
            model_name="questionthread",
            name="document",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                to="reader_core.document",
            ),
        ),
        migrations.AlterField(
            model_name="questionturn",
            name="thread",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                to="reader_core.questionthread",
            ),
        ),
        migrations.RemoveConstraint(
            model_name="questionturn",
            name="one_generating_turn_per_thread",
        ),
        migrations.RemoveConstraint(
            model_name="questionturn",
            name="question_turn_answer_matches_status",
        ),
    ]
