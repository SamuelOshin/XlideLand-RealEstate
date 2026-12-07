import logging
from typing import Any

from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils.html import escape
from rest_framework import serializers

from accounts.models import UserProfile

from .models import Realtor
from .utils import generate_random_password

logger = logging.getLogger(__name__)


def _send_realtor_credentials_email(name: str, email: str, password: str) -> None:
    """Send initial credentials email to a newly provisioned realtor user."""
    try:
        email_body = (
            "<html><body>"
            '<h2 style="color: #333;">Your Realtor Account</h2>'
            f"<p>Hello {escape(name)},</p>"
            "<p>Your login credentials are:</p>"
            f"<p><strong>Email:</strong> {escape(email)}<br><strong>Password:</strong> {escape(password)}</p>"
            "<hr>"
            '<p style="color: #888;">This is an automated message. Please do not reply.</p>'
            "</body></html>"
        )
        msg = EmailMessage(
            subject='Your Realtor Account',
            body=email_body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[email],
        )
        msg.content_subtype = 'html'
        msg.send(fail_silently=False)
    except Exception as exc:
        logger.error("Failed to send credentials email to realtor %s: %s", email, exc)


@transaction.atomic
def create_realtor_profile(*, validated_data: dict[str, Any]) -> Realtor:
    """
    Create a Realtor profile, provisioning a non-staff seller User account if needed
    and dispatching the welcome email only after transaction commit.
    """
    data = dict(validated_data)
    email = data['email'].strip()
    data['email'] = email
    user = data.pop('user', None)

    if user is None:
        existing_user = User.objects.filter(email__iexact=email).first()
        if existing_user is not None:
            if Realtor.objects.filter(user=existing_user).exists():
                raise serializers.ValidationError({'email': 'A realtor is already linked to this user account.'})
            user = existing_user
            profile, _ = UserProfile.objects.get_or_create(user=user, defaults={'role': 'seller'})
            if profile.role == 'buyer':
                profile.role = 'seller'
                profile.save(update_fields=['role'])
        else:
            password = generate_random_password()
            username = email
            if User.objects.filter(username=username).exists():
                username = f"{email}_{generate_random_password()[:4]}"
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                is_staff=False,
                is_active=True,
            )
            UserProfile.objects.get_or_create(user=user, defaults={'role': 'seller'})
            realtor_name = data.get('name', email)
            transaction.on_commit(
                lambda: _send_realtor_credentials_email(realtor_name, email, password)
            )

    return Realtor.objects.create(user=user, **data)


@transaction.atomic
def update_realtor_profile(
    *,
    instance: Realtor,
    validated_data: dict[str, Any],
    actor: User,
) -> Realtor:
    """Update a Realtor profile, restricting privileged flags (is_mvp, is_active) to staff."""
    data = dict(validated_data)
    if not actor.is_staff:
        data.pop('is_mvp', None)
        data.pop('is_active', None)

    for attr, value in data.items():
        setattr(instance, attr, value)
    instance.save()
    return instance


@transaction.atomic
def delete_realtor_profile(*, instance: Realtor) -> None:
    """Delete a Realtor profile, refusing deletion if listings still reference it."""
    if instance.listing_set.exists():
        raise serializers.ValidationError(
            {'detail': 'Cannot delete realtor while properties are still assigned to them.'}
        )
    instance.delete()
