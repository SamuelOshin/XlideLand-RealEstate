import logging

from django.conf import settings
from django.db import transaction

from .database_queue import task_processor
from .models import Contact
from .serializers import ContactSerializer
from .simple_notifications import notification_service, send_contact_notifications

logger = logging.getLogger(__name__)


def _dispatch_non_db_notifications(contact_id: int, contact_email: str, contact_data: dict) -> None:
    """Dispatch threading or synchronous notifications after transaction commit."""
    try:
        if getattr(settings, 'USE_THREADING_NOTIFICATIONS', True):
            send_contact_notifications(contact_data)
            logger.info("Contact saved and notifications queued (threading): %s", contact_email)
        else:
            notification_service._process_notifications(contact_data)
            logger.info("Contact saved and notifications sent (synchronous): %s", contact_email)
    except Exception as exc:
        logger.error("Failed to dispatch notifications for contact #%s: %s", contact_id, exc)


@transaction.atomic
def create_contact_inquiry(*, serializer: ContactSerializer, user_id: int | None = None) -> Contact:
    """Persist a validated contact inquiry and dispatch notifications."""
    contact = serializer.save(user_id=user_id, status='new')

    contact_data = {
        'id': contact.id,
        'name': contact.name,
        'email': contact.email,
        'phone': contact.phone,
        'message': contact.message,
        'contact_date': contact.contact_date.isoformat(),
    }

    if not getattr(settings, 'USE_THREADING_NOTIFICATIONS', True) and getattr(
        settings, 'USE_DATABASE_QUEUE', False
    ):
        try:
            task_processor.queue_contact_notifications(contact_data)
            logger.info("Contact saved and notifications queued (database): %s", contact.email)
        except Exception as exc:
            logger.error("Failed to queue database notifications for contact #%s: %s", contact.id, exc)
    else:
        transaction.on_commit(
            lambda: _dispatch_non_db_notifications(contact.id, contact.email, contact_data)
        )

    return contact
