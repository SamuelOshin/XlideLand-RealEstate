import math
from typing import Any

from django.db.models import Case, IntegerField, Q, QuerySet, Value, When

from .models import Listing

RANGE_FILTERS: dict[str, str] = {
    'min_price': 'price__gte',
    'max_price': 'price__lte',
    'min_sqft': 'sqft__gte',
    'max_sqft': 'sqft__lte',
    'min_bedrooms': 'bedrooms__gte',
    'min_bathrooms': 'bathrooms__gte',
}


def parse_non_negative_number(raw: Any) -> float | None:
    """
    Return a non-negative finite float, or None for blank/malformed input.
    Filters come from shareable URLs, so invalid values are ignored rather than raising 500.
    """
    if raw is None or str(raw).strip() == '':
        return None
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(value) or value < 0:
        return None
    return value


def apply_listing_query_filters(queryset: QuerySet[Listing], params: Any) -> QuerySet[Listing]:
    """Apply numeric range, property/listing type, and optional legacy search params."""
    for param, lookup in RANGE_FILTERS.items():
        value = parse_non_negative_number(params.get(param))
        if value is not None:
            queryset = queryset.filter(**{lookup: value})

    price_max = parse_non_negative_number(params.get('price_max'))
    if price_max is not None and parse_non_negative_number(params.get('max_price')) is None:
        queryset = queryset.filter(price__lte=price_max)

    property_type = params.get('property_type')
    if property_type:
        queryset = queryset.filter(property_type=property_type)

    listing_type = params.get('listing_type')
    if listing_type:
        queryset = queryset.filter(listing_type=listing_type)

    legacy_q = params.get('q')
    if legacy_q:
        queryset = queryset.filter(
            Q(title__icontains=legacy_q)
            | Q(description__icontains=legacy_q)
            | Q(address__icontains=legacy_q)
            | Q(city__icontains=legacy_q)
            | Q(state__icontains=legacy_q)
            | Q(neighborhood__icontains=legacy_q)
        )

    return queryset


def get_listings_queryset_for_action(*, action: str, user: Any, params: Any) -> QuerySet[Listing]:
    """Return the base Listing queryset scoped to the requested ViewSet action and actor."""
    base = Listing.objects.select_related('realtor', 'category').prefetch_related('features')

    if action in ('update', 'partial_update', 'destroy'):
        return base.all()

    if action == 'retrieve':
        if user and user.is_authenticated:
            if user.is_staff:
                return base.all()
            return base.filter(Q(is_published=True) | Q(realtor__user=user))
        return base.filter(is_published=True)

    published = base.filter(is_published=True).order_by('-list_date', '-id')
    return apply_listing_query_filters(published, params)


def get_featured_listings_queryset() -> QuerySet[Listing]:
    """Return featured listings, prioritizing featured -> MVP -> latest published."""
    base = Listing.objects.select_related('realtor', 'category').filter(is_published=True)
    return base.annotate(
        featured_tier=Case(
            When(is_featured=True, then=Value(0)),
            When(realtor__is_mvp=True, then=Value(1)),
            default=Value(2),
            output_field=IntegerField(),
        )
    ).order_by('featured_tier', '-list_date', '-id')
