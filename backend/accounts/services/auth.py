import logging
from typing import Any

from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken

from ..google_oauth import get_google_user_data
from ..models import UserProfile

logger = logging.getLogger(__name__)


class OAuthError(Exception):
    """Domain error raised during Google OAuth flows."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def change_user_password(user: User, new_password: str, request: Any = None) -> None:
    """Update a user's password and refresh session auth hash if a request is provided."""
    user.set_password(new_password)
    user.save()
    if request is not None:
        update_session_auth_hash(request, user)


def verify_google_tokens(
    id_token: str | None = None,
    access_token: str | None = None,
) -> dict[str, Any]:
    """Verify either a Google ID token or access token and return normalized user data."""
    if not id_token and not access_token:
        raise OAuthError('Either id_token or access_token is required', status_code=400)

    google_user_data = (
        get_google_user_data(id_token, 'id_token')
        if id_token
        else get_google_user_data(access_token, 'access_token')
    )
    if not google_user_data or not google_user_data.get('google_id') or not google_user_data.get('email'):
        raise OAuthError('Invalid Google token', status_code=401)
    return google_user_data


@transaction.atomic
def login_or_register_google_user(google_user_data: dict[str, Any]) -> dict[str, Any]:
    """
    Find an existing user by Google ID or email, or create a new buyer account,
    and return JWT tokens plus serialized user payload.
    """
    google_id = google_user_data.get('google_id')
    email = google_user_data.get('email')
    if not google_id or not email:
        raise OAuthError('Invalid Google user data', status_code=401)
    picture = google_user_data.get('picture', '')
    email_verified = google_user_data.get('email_verified', False)
    now = timezone.now()

    user_profile = UserProfile.objects.select_related('user').filter(google_id=google_id).first()
    if user_profile is not None:
        user = user_profile.user
        user_profile.google_email = email
        user_profile.google_picture = picture
        user_profile.google_verified = email_verified
        user_profile.last_login_date = now
        user_profile.save()
        logger.info("Existing Google user logged in: %s", user.email)
    else:
        user = User.objects.filter(email=email).first()
        if user is not None:
            user_profile, _ = UserProfile.objects.get_or_create(user=user)
            user_profile.google_id = google_id
            user_profile.google_email = email
            user_profile.google_picture = picture
            user_profile.is_google_user = True
            user_profile.google_verified = email_verified
            user_profile.last_login_date = now
            user_profile.save()
            logger.info("Linked Google account to existing user: %s", user.email)
        else:
            user = User.objects.create_user(
                username=email,
                email=email,
                first_name=google_user_data.get('given_name', ''),
                last_name=google_user_data.get('family_name', ''),
            )
            user_profile, _ = UserProfile.objects.get_or_create(
                user=user,
                defaults={
                    'role': 'buyer',
                    'google_id': google_id,
                    'google_email': email,
                    'google_picture': picture,
                    'is_google_user': True,
                    'google_verified': email_verified,
                    'is_verified': email_verified,
                    'last_login_date': now,
                },
            )
            logger.info("Created new Google user: %s", user.email)

    if not user.is_active:
        raise OAuthError('User account is disabled', status_code=403)

    refresh = RefreshToken.for_user(user)
    access_token = refresh.access_token

    return {
        'access': str(access_token),
        'refresh': str(refresh),
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'profile': {
                'role': user_profile.role,
                'avatar': user_profile.avatar.url if user_profile.avatar else None,
                'google_picture': user_profile.google_picture,
                'is_google_user': user_profile.is_google_user,
                'is_verified': user_profile.is_verified,
            },
        },
        'message': 'Google OAuth2 login successful',
    }


@transaction.atomic
def link_google_account_to_user(user: User, google_user_data: dict[str, Any]) -> dict[str, Any]:
    """Link a verified Google account to an already authenticated user."""
    google_id = google_user_data.get('google_id')
    email = google_user_data.get('email')
    if not google_id or not email:
        raise OAuthError('Invalid Google user data', status_code=401)
    if UserProfile.objects.filter(google_id=google_id).exclude(user=user).exists():
        raise OAuthError('This Google account is already linked to another user', status_code=400)

    user_profile, _ = UserProfile.objects.get_or_create(user=user)
    user_profile.google_id = google_id
    user_profile.google_email = google_user_data['email']
    user_profile.google_picture = google_user_data.get('picture', '')
    user_profile.is_google_user = True
    user_profile.google_verified = google_user_data.get('email_verified', False)
    user_profile.save()

    logger.info("Linked Google account to user: %s", user.email)
    return {
        'message': 'Google account linked successfully',
        'google_email': google_user_data['email'],
        'google_verified': google_user_data.get('email_verified', False),
    }


@transaction.atomic
def unlink_google_account_from_user(user: User) -> dict[str, str]:
    """Unlink a Google account from the authenticated user."""
    user_profile, _ = UserProfile.objects.get_or_create(user=user)
    if not user_profile.is_google_user:
        raise OAuthError('No Google account linked to this user', status_code=400)

    user_profile.google_id = None
    user_profile.google_email = None
    user_profile.google_picture = None
    user_profile.is_google_user = False
    user_profile.google_verified = False
    user_profile.save()

    logger.info("Unlinked Google account from user: %s", user.email)
    return {'message': 'Google account unlinked successfully'}
