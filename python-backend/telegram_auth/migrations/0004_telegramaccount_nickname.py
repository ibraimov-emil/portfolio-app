from django.db import migrations, models


def fill_nickname(apps, schema_editor):
    TelegramAccount = apps.get_model("telegram_auth", "TelegramAccount")
    for account in TelegramAccount.objects.exclude(username="").filter(
        nickname=""
    ):
        account.nickname = account.username[:64]
        account.save(update_fields=["nickname"])


class Migration(migrations.Migration):

    dependencies = [
        ("telegram_auth", "0003_telegramaccount_tracker_reminders"),
    ]

    operations = [
        migrations.AddField(
            model_name="telegramaccount",
            name="nickname",
            field=models.CharField(blank=True, max_length=64),
        ),
        migrations.RunPython(fill_nickname, migrations.RunPython.noop),
    ]
