from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import QuerySet

from listings.models import Listing

from ..models import Conversation, Message, Notification, Tour, UserActivity


@transaction.atomic
def record_tour_scheduled(user: User, tour: Tour) -> Tour:
    """
    Notify the listing's realtor user (when linked) and log user activity
    after a tour is created.
    """
    realtor = tour.realtor or getattr(tour.listing, 'realtor', None)
    realtor_user = getattr(realtor, 'user', None) if realtor is not None else None
    if realtor_user is not None:
        Notification.objects.create(
            user=realtor_user,
            type='tour_confirmed',
            title='New Tour Request',
            message=f'{tour.user.get_full_name() or tour.user.username} requested a tour for {tour.listing.title}',
            listing=tour.listing,
        )

    UserActivity.objects.create(
        user=user,
        activity_type='tour_scheduled',
        description=f'Scheduled tour for "{tour.listing.title}"',
        listing=tour.listing,
    )
    return tour


@transaction.atomic
def cancel_tour(user: User, tour: Tour) -> bool:
    """Cancel a pending or confirmed tour and log activity. Returns True if cancelled."""
    if tour.status not in ('pending', 'confirmed'):
        return False

    tour.status = 'cancelled'
    tour.save()

    UserActivity.objects.create(
        user=user,
        activity_type='tour_cancelled',
        description=f'Cancelled tour for "{tour.listing.title}"',
        listing=tour.listing,
    )
    return True


def get_conversation_messages_and_mark_read(user: User, conversation: Conversation) -> QuerySet[Message]:
    """Return ordered messages for a conversation and mark incoming unread messages as read."""
    messages = Message.objects.filter(conversation=conversation).order_by('created_at')
    messages.filter(is_read=False).exclude(sender=user).update(is_read=True)
    return messages


@transaction.atomic
def send_conversation_message(user: User, conversation: Conversation, content: str) -> Message:
    """Create a message in a conversation, notify other participants, and log activity."""
    message = Message.objects.create(
        conversation=conversation,
        sender=user,
        content=content,
    )

    sender_label = user.get_full_name() or user.username
    for participant in conversation.participants.exclude(id=user.id):
        Notification.objects.create(
            user=participant,
            type='message_received',
            title='New Message',
            message=f'New message from {sender_label}',
            listing=conversation.listing,
        )

    UserActivity.objects.create(
        user=user,
        activity_type='message_sent',
        description='Sent message in conversation',
        listing=conversation.listing,
    )
    return message


@transaction.atomic
def start_or_get_conversation(
    user: User,
    other_user: User,
    *,
    property_obj: Listing | None = None,
    initial_message: str | None = None,
) -> tuple[Conversation, bool]:
    """
    Return an existing conversation between two users for a listing,
    or create a new one (optionally with an initial message and notification).
    """
    if other_user.id == user.id:
        raise ValueError('Cannot start a conversation with yourself')

    existing_conversation = (
        Conversation.objects.filter(participants=user)
        .filter(participants=other_user)
        .filter(listing=property_obj)
        .first()
    )
    if existing_conversation is not None:
        if initial_message:
            send_conversation_message(user, existing_conversation, initial_message)
        return existing_conversation, False

    conversation = Conversation.objects.create(
        listing=property_obj,
        subject=f'Inquiry about {property_obj.title}' if property_obj else 'General Inquiry',
    )
    conversation.participants.add(user, other_user)

    if initial_message:
        Message.objects.create(
            conversation=conversation,
            sender=user,
            content=initial_message,
        )
        sender_label = user.get_full_name() or user.username
        Notification.objects.create(
            user=other_user,
            type='message_received',
            title='New Conversation',
            message=f'{sender_label} started a conversation',
            listing=property_obj,
        )

    return conversation, True
