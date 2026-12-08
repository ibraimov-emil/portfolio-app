from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("telegram_auth", "0004_telegramaccount_nickname"),
    ]

    operations = [
        migrations.AddField(
            model_name="telegramaccount",
            name="bio",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="telegramaccount",
            name="avatar",
            field=models.TextField(blank=True),
        ),
    ]
