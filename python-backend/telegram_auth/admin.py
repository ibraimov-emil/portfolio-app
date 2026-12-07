from django.contrib import admin

from .models import TelegramAccount


@admin.register(TelegramAccount)
class TelegramAccountAdmin(admin.ModelAdmin):
    list_display = ("telegram_id", "username", "first_name", "last_name", "user")
    search_fields = ("telegram_id", "username", "first_name", "last_name")
    raw_id_fields = ("user",)
