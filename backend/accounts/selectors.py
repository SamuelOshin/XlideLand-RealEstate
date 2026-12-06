import logging
from datetime import timedelta
from typing import Any

from django.contrib.auth.models import User
from django.db.models import Count, Q, QuerySet
from django.utils import timezone

from listings.models import Listing
from realtors.models import Realtor

from .models import (
    Conversation,
    FileUpload,
    Message,
    Notification,
    PropertyAlert,
    Tour,
    UserActivity,
    UserFavorite,
)
from .serializers import FileUploadSerializer, UserActivitySerializer, UserSerializer

logger = logging.getLogger(__name__)


def get_dashboard_stats(user: User) -> dict[str, Any]:
    """Aggregate dashboard statistics for the authenticated user."""
    user_listings = Listing.objects.filter(realtor__user=user)
    recent_activities = UserActivity.objects.filter(user=user).order_by('-created_at')[:10]

    tours = Tour.objects.filter(user=user)
    pending_tours = tours.filter(status='pending').count()
    confirmed_tours = tours.filter(status='confirmed').count()

    favorites_count = UserFavorite.objects.filter(user=user).count()
    unread_notifications = Notification.objects.filter(user=user, is_read=False).count()
    unread_messages = Message.objects.filter(
        conversation__participants=user,
        is_read=False,
    ).exclude(sender=user).count()
    active_alerts = PropertyAlert.objects.filter(user=user, is_active=True).count()

    return {
        'user_info': UserSerializer(user).data,
        'properties': {
            'total_listings': user_listings.count(),
            'active_listings': user_listings.filter(is_published=True).count(),
            'favorites_count': favorites_count,
        },
        'tours': {
            'total_tours': tours.count(),
            'pending_tours': pending_tours,
            'confirmed_tours': confirmed_tours,
            'completed_tours': tours.filter(status='completed').count(),
        },
        'communications': {
            'unread_messages': unread_messages,
            'unread_notifications': unread_notifications,
            'active_conversations': Conversation.objects.filter(participants=user).count(),
        },
        'alerts': {
            'active_alerts': active_alerts,
        },
        'recent_activities': UserActivitySerializer(recent_activities, many=True).data,
    }


def get_user_analytics(user: User, days: int = 30) -> dict[str, Any]:
    """Compute activity, tour, and property interaction analytics over a rolling window."""
    start_date = timezone.now() - timedelta(days=days)

    activities = UserActivity.objects.filter(
        user=user,
        created_at__gte=start_date,
    ).values('activity_type').annotate(count=Count('id'))

    tour_stats = Tour.objects.filter(
        user=user,
        created_at__gte=start_date,
    ).values('status').annotate(count=Count('id'))

    viewed_properties = UserActivity.objects.filter(
        user=user,
        activity_type='property_view',
        created_at__gte=start_date,
    ).count()

    favorites_added = UserActivity.objects.filter(
        user=user,
        activity_type='property_saved',
        created_at__gte=start_date,
    ).count()

    return {
        'period_days': days,
        'activity_summary': list(activities),
        'tour_statistics': list(tour_stats),
        'property_interactions': {
            'views': viewed_properties,
            'favorites_added': favorites_added,
        },
        'engagement_score': min(100, viewed_properties * 2),
    }


def search_other_users(current_user: User, query: str, limit: int = 10) -> QuerySet[User]:
    """Search users by username, name, or email excluding the requesting user."""
    return User.objects.filter(
        Q(username__icontains=query)
        | Q(first_name__icontains=query)
        | Q(last_name__icontains=query)
        | Q(email__icontains=query)
    ).exclude(id=current_user.id)[:limit]


def get_user_avatar_file(user: User) -> FileUpload | None:
    """Return the user's most recent completed avatar upload, if any."""
    return FileUpload.objects.filter(
        user=user,
        file_type='avatar',
        upload_status='completed',
    ).order_by('-uploaded_at').first()


def get_user_files(
    user: User,
    *,
    file_type: str | None = None,
    category: str | None = None,
) -> QuerySet[FileUpload]:
    """Return completed files uploaded by the user with optional filters."""
    queryset = FileUpload.objects.filter(
        user=user,
        upload_status='completed',
    ).order_by('-uploaded_at')

    if file_type:
        queryset = queryset.filter(file_type=file_type)
    if category:
        queryset = queryset.filter(category=category)

    return queryset


def get_property_images_page(property_id: str, *, page: int = 1, limit: int = 10) -> dict[str, Any]:
    """Paginate uploaded property images merged with legacy Listing photo_* fields."""
    if page < 1 or limit < 1:
        raise ValueError('page and limit must be positive integers')
    limit = min(limit, 50)
    offset = (page - 1) * limit

    property_images_queryset = FileUpload.objects.filter(
        property_id=property_id,
        file_type='property-image',
        upload_status='completed',
    ).order_by('uploaded_at')

    total_uploaded_images = property_images_queryset.count()
    paginated_property_images = property_images_queryset[offset:offset + limit]

    traditional_photos: list[dict[str, Any]] = []
    total_traditional_photos = 0
    try:
        property_obj = Listing.objects.get(id=property_id)

        all_traditional_photos: list[dict[str, Any]] = []
        if property_obj.photo_main:
            all_traditional_photos.append({
                'url': property_obj.photo_main,
                'is_main': True,
                'type': 'main',
            })

        for i in range(1, 7):
            photo_field = getattr(property_obj, f'photo_{i}', None)
            if photo_field:
                all_traditional_photos.append({
                    'url': photo_field,
                    'is_main': False,
                    'type': f'photo_{i}',
                })

        total_traditional_photos = len(all_traditional_photos)
        remaining_slots = limit - len(paginated_property_images)
        if remaining_slots > 0 and offset < total_uploaded_images + total_traditional_photos:
            traditional_offset = max(0, offset - total_uploaded_images)
            if traditional_offset < len(all_traditional_photos):
                traditional_photos = all_traditional_photos[
                    traditional_offset:traditional_offset + remaining_slots
                ]
    except Exception as exc:
        logger.warning("Could not fetch traditional photos for property %s: %s", property_id, exc)
        traditional_photos = []
        total_traditional_photos = 0

    uploaded_images = FileUploadSerializer(paginated_property_images, many=True).data

    total_images = total_uploaded_images + total_traditional_photos
    total_pages = (total_images + limit - 1) // limit
    has_next = page < total_pages
    has_previous = page > 1

    return {
        'uploaded_images': uploaded_images,
        'traditional_photos': traditional_photos,
        'pagination': {
            'page': page,
            'limit': limit,
            'total_images': total_images,
            'total_uploaded_images': total_uploaded_images,
            'total_traditional_photos': total_traditional_photos,
            'total_pages': total_pages,
            'has_next': has_next,
            'has_previous': has_previous,
            'next_page': page + 1 if has_next else None,
            'previous_page': page - 1 if has_previous else None,
        },
        'property_id': property_id,
    }


def get_user_realtor_profile(user: User) -> Realtor | None:
    """Return the Realtor profile linked to the given user, or None."""
    return Realtor.objects.filter(user=user).first()


def get_admin_user_stats() -> dict[str, int]:
    """Aggregate user counts for the admin user management dashboard."""
    total_users = User.objects.count()
    active_users = User.objects.filter(is_active=True).count()
    staff_users = User.objects.filter(is_staff=True).count()
    recent_users = User.objects.filter(
        date_joined__gte=timezone.now() - timedelta(days=30),
    ).count()

    return {
        'total_users': total_users,
        'active_users': active_users,
        'inactive_users': total_users - active_users,
        'staff_users': staff_users,
        'recent_registrations': recent_users,
    }
