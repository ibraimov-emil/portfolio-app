from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("tracker", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="timeentry",
            name="last_reminder_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
