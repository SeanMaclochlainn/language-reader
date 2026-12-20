from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("reader_core", "0015_alter_questionthread_document"),
    ]

    operations = [
        migrations.AddField(
            model_name="questionturn",
            name="position",
            field=models.PositiveIntegerField(null=True),
        ),
        migrations.RunSQL(
            """
            UPDATE reader_core_questionturn AS turn
            SET position = ordered.position
            FROM (
                SELECT id, ROW_NUMBER() OVER (PARTITION BY thread_id ORDER BY id) AS position
                FROM reader_core_questionturn
            ) AS ordered
            WHERE turn.id = ordered.id
            """,
            reverse_sql=migrations.RunSQL.noop,
        ),
        migrations.AlterField(
            model_name="questionturn",
            name="position",
            field=models.PositiveIntegerField(),
        ),
        migrations.AlterModelOptions(
            name="questionturn",
            options={"ordering": ["position"]},
        ),
        migrations.AddConstraint(
            model_name="questionturn",
            constraint=models.UniqueConstraint(
                fields=["thread", "position"], name="unique_question_turn_position"
            ),
        ),
    ]
