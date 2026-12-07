from datetime import timedelta
from typing import Any

from django.db.models import Count, Q, QuerySet
from django.utils import timezone

from .models import Contact


def get_contacts_queryset(
    *,
    status_filter: str | None = None,
    contact_type: str | None = None,
    search: str | None = None,
) -> QuerySet[Contact]:
    """Return filtered contacts queryset for staff administrators."""
    queryset = Contact.objects.all().order_by('-contact_date', '-id')

    if status_filter:
        queryset = queryset.filter(status=status_filter)
    if contact_type:
        queryset = queryset.filter(contact_type=contact_type)
    if search:
        queryset = queryset.filter(Q(name__icontains=search) | Q(email__icontains=search))

    return queryset


def get_user_contacts_queryset(user_id: int) -> QuerySet[Contact]:
    """Return contacts submitted by a specific user."""
    return Contact.objects.filter(user_id=user_id).order_by('-contact_date', '-id')


def get_contact_stats() -> dict[str, Any]:
    """Aggregate contact counts and status breakdown for the admin dashboard."""
    total_contacts = Contact.objects.count()
    new_contacts = Contact.objects.filter(status='new').count()
    this_week = timezone.localdate() - timedelta(days=7)

    status_stats = Contact.objects.values('status').annotate(count=Count('id'))
    recent_contacts = Contact.objects.filter(contact_date__gte=this_week).count()

    return {
        'total_contacts': total_contacts,
        'new_contacts': new_contacts,
        'recent_contacts': recent_contacts,
        'status_breakdown': list(status_stats),
    }
