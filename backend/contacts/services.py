import logging

from django.conf import settings
from django.db import transaction

from .database_queue import task_processor
from .models import Contact
from .serializers import ContactSerializer
from .simple_notifications import notification_service, send_contact_notifications

logger = logging.getLogger(__name__)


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

    try:
        if getattr(settings, 'USE_THREADING_NOTIFICATIONS', True):
            send_contact_notifications(contact_data)
            logger.info("Contact saved and notifications queued (threading): %s", contact.email)
        elif getattr(settings, 'USE_DATABASE_QUEUE', False):
            task_processor.queue_contact_notifications(contact_data)
            logger.info("Contact saved and notifications queued (database): %s", contact.email)
        else:
            notification_service._process_notifications(contact_data)
            logger.info("Contact saved and notifications sent (synchronous): %s", contact.email)
    except Exception as exc:
        logger.error("Failed to dispatch notifications for contact #%s: %s", contact.id, exc)

    return contact
