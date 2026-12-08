from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("tracker", "0002_timeentry_last_reminder_at"),
    ]

    operations = [
        migrations.AddField(
            model_name="timeentry",
            name="telegram_chat_id",
            field=models.BigIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="timeentry",
            name="telegram_message_id",
            field=models.BigIntegerField(blank=True, null=True),
        ),
    ]
