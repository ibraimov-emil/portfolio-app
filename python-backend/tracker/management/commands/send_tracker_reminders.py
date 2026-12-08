from django.core.management.base import BaseCommand

from tracker.telegram import send_running_reminders


class Command(BaseCommand):
    help = (
        "Send an hourly Telegram reminder for every running tracker timer. "
        "Run it from cron/systemd timers (once an hour)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Only report how many reminders are due.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            from tracker.telegram import REMINDER_INTERVAL
            from tracker.models import TimeEntry
            from django.utils import timezone

            now = timezone.now()
            due = 0
            for entry in TimeEntry.objects.filter(ended_at__isnull=True):
                if now - entry.started_at < REMINDER_INTERVAL:
                    continue
                if (
                    entry.last_reminder_at
                    and now - entry.last_reminder_at < REMINDER_INTERVAL
                ):
                    continue
                due += 1
            self.stdout.write(f"Due reminders: {due}")
            return

        sent = send_running_reminders()
        self.stdout.write(self.style.SUCCESS(f"Reminders sent: {sent}"))
