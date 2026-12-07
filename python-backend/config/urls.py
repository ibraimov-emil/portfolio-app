from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/marketplace/', include('marketplace.urls')),
    path('api/tracker/', include('tracker.urls')),
    path('api/auth/', include('telegram_auth.urls')),
]
