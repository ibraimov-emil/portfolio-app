"""Telegram UI for the time tracker.

The public bot (@cv_emil_bot) is served by Django's webhook, so tracker
commands and inline buttons live here. The separate Node.js bot under
``telegram-bot/`` uses its own token and is not involved.
"""

from __future__ import annotations

import re
from datetime import timedelta

from django.conf import settings
from django.db import IntegrityError
from django.utils import timezone
from django.utils.html import escape

from telegram_auth.models import TelegramAccount
from telegram_auth.services import (
    answer_callback_query,
    edit_telegram_message,
    send_telegram_message,
)

from .models import Project, TimeEntry

CALLBACK_PREFIX = "trk:"
REMINDER_INTERVAL = timedelta(minutes=55)
TRACKER_COMMANDS = {
    "start",
    "tracker",
    "status",
    "stop",
    "menu",
    "help",
    "reminders",
}


def format_duration(seconds: int) -> str:
    seconds = max(0, int(seconds))
    minutes = seconds // 60
    hours, minutes = divmod(minutes, 60)
    if hours and minutes:
        return f"{hours} ч {minutes} мин"
    if hours:
        return f"{hours} ч"
    return f"{minutes} мин"


def _entry_label(entry: TimeEntry) -> str:
    if entry.task_id and entry.task:
        return f"{entry.project.name} / {entry.task.name}"
    return entry.project.name


def _account_for(telegram_id) -> TelegramAccount | None:
    try:
        telegram_id = int(telegram_id)
    except (TypeError, ValueError):
        return None
    return (
        TelegramAccount.objects.select_related("user")
        .filter(telegram_id=telegram_id)
        .first()
    )


def _account_for_entry(entry: TimeEntry) -> TelegramAccount | None:
    return (
        TelegramAccount.objects.select_related("user")
        .filter(user_id=entry.owner_id)
        .order_by("telegram_id")
        .first()
    )


def _active_entry(user) -> TimeEntry | None:
    return (
        TimeEntry.objects.filter(owner=user, ended_at__isnull=True)
        .select_related("project", "task")
        .first()
    )


def _tracker_url() -> str:
    base = (getattr(settings, "TELEGRAM_WEBAPP_URL", "") or "").rstrip("/")
    return f"{base}/tools/tracker" if base else ""


def _running_keyboard() -> dict:
    return {
        "inline_keyboard": [
            [{"text": "⏹ Остановить", "callback_data": f"{CALLBACK_PREFIX}stop"}],
            [{"text": "🔄 Обновить", "callback_data": f"{CALLBACK_PREFIX}refresh"}],
        ]
    }


def _restart_keyboard(project_id: int) -> dict:
    return {
        "inline_keyboard": [
            [
                {
                    "text": "▶️ Запустить снова",
                    "callback_data": f"{CALLBACK_PREFIX}start:{project_id}",
                }
            ]
        ]
    }


def _idle_keyboard(user) -> dict:
    projects = list(
        Project.objects.filter(owner=user, is_archived=False).order_by("name")[:8]
    )
    rows = []
    for project in projects:
        label = project.name if len(project.name) <= 32 else f"{project.name[:31]}…"
        rows.append(
            [
                {
                    "text": f"▶️ {label}",
                    "callback_data": f"{CALLBACK_PREFIX}start:{project.id}",
                }
            ]
        )
    if not projects and _tracker_url():
        rows.append([{"text": "Открыть трекер", "url": _tracker_url()}])
    rows.append([{"text": "🔄 Обновить", "callback_data": f"{CALLBACK_PREFIX}refresh"}])
    return {"inline_keyboard": rows}


def _running_text(entry: TimeEntry, heading: str) -> str:
    seconds = max(0, int((timezone.now() - entry.started_at).total_seconds()))
    started = timezone.localtime(entry.started_at).strftime("%H:%M")
    return (
        f"{heading}\n\n"
        f"<b>{escape(_entry_label(entry))}</b>\n"
        f"Идёт: {format_duration(seconds)}\n"
        f"Старт: {started}"
    )


def _stopped_text(entry: TimeEntry) -> str:
    return (
        "⏹ <b>Трекер остановлен</b>\n\n"
        f"<b>{escape(_entry_label(entry))}</b>\n"
        f"Итого: {format_duration(entry.duration_seconds)}"
    )


def build_status(user):
    """Return ``(text, reply_markup)`` describing the current timer."""
    entry = _active_entry(user)
    if entry is None:
        has_projects = Project.objects.filter(
            owner=user, is_archived=False
        ).exists()
        if has_projects:
            text = (
                "⏸ <b>Трекер не запущен</b>\n\n"
                "Выбери проект, чтобы запустить таймер:"
            )
        else:
            text = (
                "⏸ <b>Трекер не запущен</b>\n\n"
                "У тебя пока нет проектов. Создай проект на сайте, "
                "и я смогу запускать таймер по кнопке."
            )
        return text, _idle_keyboard(user)

    return _running_text(entry, "⏱ <b>Трекер запущен</b>"), _running_keyboard()


def notify_timer_started(entry: TimeEntry) -> bool:
    account = _account_for_entry(entry)
    if account is None:
        return False
    send_telegram_message(
        account.telegram_id,
        _running_text(entry, "▶️ <b>Трекер запущен</b>"),
        _running_keyboard(),
        parse_mode="HTML",
    )
    return True


def notify_timer_stopped(entry: TimeEntry) -> bool:
    account = _account_for_entry(entry)
    if account is None:
        return False
    send_telegram_message(
        account.telegram_id,
        _stopped_text(entry),
        _restart_keyboard(entry.project_id),
        parse_mode="HTML",
    )
    return True


def notify_timer_reminder(entry: TimeEntry) -> bool:
    account = _account_for_entry(entry)
    if account is None or not account.tracker_reminders:
        return False
    text = _running_text(entry, "⏰ <b>Трекер всё ещё запущен</b>")
    key = _running_keyboard()
    key["inline_keyboard"].append(
        [
            {
                "text": "🔕 Не напоминать",
                "callback_data": f"{CALLBACK_PREFIX}mute",
            }
        ]
    )
    send_telegram_message(
        account.telegram_id,
        f"{text}\n\nНе забудь остановить, если уже закончил.",
        key,
        parse_mode="HTML",
    )
    return True


def send_running_reminders() -> int:
    """Send an hourly reminder for every running timer that needs one."""
    now = timezone.now()
    sent = 0
    entries = (
        TimeEntry.objects.filter(ended_at__isnull=True)
        .select_related("project", "task")
        .order_by("started_at")
    )
    for entry in entries:
        if now - entry.started_at < REMINDER_INTERVAL:
            continue
        if (
            entry.last_reminder_at
            and now - entry.last_reminder_at < REMINDER_INTERVAL
        ):
            continue
        if notify_timer_reminder(entry):
            entry.last_reminder_at = now
            entry.save(update_fields=["last_reminder_at"])
            sent += 1
    return sent


def _command_of(text: str) -> str | None:
    match = re.match(r"^/([a-zA-Z0-9_]+)(?:@\w+)?(?:\s|$)", text or "")
    return match.group(1).lower() if match else None


def _edit_status(chat_id, message_id, user) -> None:
    if not chat_id or not message_id:
        return
    text, keyboard = build_status(user)
    edit_telegram_message(
        chat_id, message_id, text, keyboard, parse_mode="HTML"
    )


def handle_tracker_callback(callback_query: dict) -> bool:
    """Handle inline-button presses. Returns True when the update was ours."""
    data = str(callback_query.get("data") or "")
    if not data.startswith(CALLBACK_PREFIX):
        return False

    query_id = callback_query.get("id")
    message = callback_query.get("message") or {}
    chat_id = (message.get("chat") or {}).get("id")
    message_id = message.get("message_id")
    account = _account_for((callback_query.get("from") or {}).get("id"))

    if account is None:
        answer_callback_query(
            query_id,
            "Сначала войди на сайт через Telegram, потом управляй трекером.",
            show_alert=True,
        )
        return True

    user = account.user
    action = data[len(CALLBACK_PREFIX) :]

    if action == "mute":
        account.tracker_reminders = False
        account.save(update_fields=["tracker_reminders", "updated_at"])
        answer_callback_query(
            query_id,
            "Напоминания выключены. Включить: /reminders on",
        )
        _edit_status(chat_id, message_id, user)
        return True

    if action == "refresh":
        _edit_status(chat_id, message_id, user)
        answer_callback_query(query_id, "Обновлено")
        return True

    if action == "stop":
        entry = _active_entry(user)
        if entry is None:
            answer_callback_query(
                query_id, "Трекер уже остановлен.", show_alert=True
            )
            _edit_status(chat_id, message_id, user)
            return True
        entry.ended_at = timezone.now()
        entry.save(update_fields=["ended_at"])
        if chat_id and message_id:
            edit_telegram_message(
                chat_id,
                message_id,
                _stopped_text(entry),
                _restart_keyboard(entry.project_id),
                parse_mode="HTML",
            )
        answer_callback_query(query_id, "Остановлено")
        return True

    if action.startswith("start:"):
        try:
            project_id = int(action.split(":", 1)[1])
        except (TypeError, ValueError):
            answer_callback_query(query_id, "Проект не найден.", show_alert=True)
            return True

        project = Project.objects.filter(
            pk=project_id, owner=user, is_archived=False
        ).first()
        if project is None:
            answer_callback_query(query_id, "Проект не найден.", show_alert=True)
            return True
        if _active_entry(user):
            answer_callback_query(
                query_id, "Трекер уже запущен.", show_alert=True
            )
            return True

        try:
            TimeEntry.objects.create(owner=user, project=project)
        except IntegrityError:
            answer_callback_query(
                query_id, "Трекер уже запущен.", show_alert=True
            )
            return True
        _edit_status(chat_id, message_id, user)
        answer_callback_query(query_id, f"Запущено: {project.name}")
        return True

    answer_callback_query(query_id, "Неизвестное действие", show_alert=True)
    return True


def handle_tracker_message(message: dict) -> bool:
    """Handle tracker commands. Returns True when the message was ours."""
    text = (message.get("text") or "").strip()
    command = _command_of(text)
    if command not in TRACKER_COMMANDS:
        return False

    chat_id = (message.get("chat") or {}).get("id")
    if not chat_id:
        return True
    account = _account_for((message.get("from") or {}).get("id"))
    if account is None:
        send_telegram_message(
            chat_id,
            "Сначала войди на сайт через Telegram, потом я смогу "
            "управлять трекером.\n\nОткрой сайт и нажми "
            "«Войти через Telegram».",
            parse_mode="HTML",
        )
        return True

    user = account.user

    if command == "reminders":
        parts = text.split()
        value = parts[1].lower() if len(parts) > 1 else ""
        if value in {"on", "вкл", "включить"}:
            account.tracker_reminders = True
            account.save(update_fields=["tracker_reminders", "updated_at"])
            send_telegram_message(chat_id, "🔔 Напоминания включены.")
        elif value in {"off", "выкл", "выключить"}:
            account.tracker_reminders = False
            account.save(update_fields=["tracker_reminders", "updated_at"])
            send_telegram_message(chat_id, "🔕 Напоминания выключены.")
        else:
            state = "включены" if account.tracker_reminders else "выключены"
            send_telegram_message(
                chat_id,
                f"Напоминания {state}. Переключить: /reminders on или "
                "/reminders off",
            )
        return True

    if command == "stop":
        entry = _active_entry(user)
        if entry is None:
            send_telegram_message(chat_id, "Трекер не запущен.")
            return True
        entry.ended_at = timezone.now()
        entry.save(update_fields=["ended_at"])
        send_telegram_message(
            chat_id,
            _stopped_text(entry),
            _restart_keyboard(entry.project_id),
            parse_mode="HTML",
        )
        return True

    status_text, keyboard = build_status(user)
    send_telegram_message(
        chat_id, status_text, keyboard, parse_mode="HTML"
    )
    return True
