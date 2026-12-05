from rest_framework.authentication import BaseAuthentication
from django.contrib.auth.models import User
from jose import jwt, JWTError
from django.conf import settings
import time

class StrapiJWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None

        parts = auth_header.split(' ')
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return None

        token = parts[1]
        if not token or token in ('null', 'undefined'):
            return None

        try:
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=['HS256'])
        except JWTError:
            return None

        if 'exp' in payload and payload['exp'] < time.time():
            return None

        strapi_id = payload.get('id')
        if not strapi_id:
            return None

        username = f"strapi_{strapi_id}"
        user, _ = User.objects.get_or_create(username=username)
        return (user, None)

    def authenticate_header(self, request):
        return 'Bearer'
