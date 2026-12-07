from django.contrib import admin

from .models import TelegramAccount, TelegramLoginRequest


@admin.register(TelegramAccount)
class TelegramAccountAdmin(admin.ModelAdmin):
    list_display = ("telegram_id", "username", "first_name", "last_name", "user")
    search_fields = ("telegram_id", "username", "first_name", "last_name")
    raw_id_fields = ("user",)


@admin.register(TelegramLoginRequest)
class TelegramLoginRequestAdmin(admin.ModelAdmin):
    list_display = (
        "token",
        "telegram_id",
        "created_at",
        "confirmed_at",
        "consumed_at",
    )
    search_fields = ("token", "telegram_id")
    readonly_fields = ("token", "created_at", "confirmed_at", "consumed_at")
