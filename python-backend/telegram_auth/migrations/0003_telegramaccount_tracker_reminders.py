from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("telegram_auth", "0002_telegramloginrequest"),
    ]

    operations = [
        migrations.AddField(
            model_name="telegramaccount",
            name="tracker_reminders",
            field=models.BooleanField(default=True),
        ),
    ]
