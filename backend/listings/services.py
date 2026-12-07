from typing import Any

from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from realtors.models import Realtor

from .models import (
    Listing,
    ListingAnalytics,
    PriceHistory,
    PropertyFeature,
    PropertyModeration,
)


def _sync_listing_features(listing: Listing, feature_names: list[str]) -> None:
    features = []
    for name in feature_names:
        cleaned = name.strip()
        if cleaned:
            feature, _ = PropertyFeature.objects.get_or_create(name=cleaned)
            features.append(feature)
    listing.features.set(features)


@transaction.atomic
def create_listing(*, actor: User, validated_data: dict[str, Any]) -> Listing:
    """
    Create a new Listing, binding the authenticated seller's active Realtor profile
    (unless staff overrides), and initialize ListingAnalytics and initial PriceHistory.
    """
    data = dict(validated_data)
    feature_names = data.pop('features', None)

    if actor.is_staff:
        realtor = data.get('realtor') or Realtor.objects.filter(user=actor).first()
        if realtor is None:
            raise serializers.ValidationError({'realtor': 'Realtor is required.'})
        data['realtor'] = realtor
    else:
        realtor = Realtor.objects.filter(user=actor, is_active=True).first()
        if realtor is None:
            raise serializers.ValidationError({'realtor': 'Active realtor profile required.'})
        data['realtor'] = realtor
        data['is_featured'] = False

    listing = Listing.objects.create(**data)
    if feature_names:
        _sync_listing_features(listing, feature_names)

    ListingAnalytics.objects.get_or_create(listing=listing)
    PriceHistory.objects.create(
        listing=listing,
        price=listing.price,
        event_type='listed',
    )
    return listing


@transaction.atomic
def update_listing(*, actor: User, instance: Listing, validated_data: dict[str, Any]) -> Listing:
    """
    Update an existing Listing, restricting is_featured to staff and recording
    PriceHistory when the price changes.
    """
    data = dict(validated_data)
    feature_names = data.pop('features', None)

    if not actor.is_staff:
        data.pop('is_featured', None)

    old_price = instance.price
    for attr, value in data.items():
        setattr(instance, attr, value)
    instance.save()

    if feature_names is not None:
        _sync_listing_features(instance, feature_names)

    if 'price' in data and instance.price != old_price:
        event_type = 'price_increase' if instance.price > old_price else 'price_decrease'
        PriceHistory.objects.create(
            listing=instance,
            price=instance.price,
            event_type=event_type,
        )

    return instance


@transaction.atomic
def approve_property_moderation(*, moderation: PropertyModeration, reviewer: User) -> PropertyModeration:
    """Approve a property moderation record and publish its listing."""
    moderation.status = 'approved'
    moderation.reviewed_by = reviewer
    moderation.reviewed_date = timezone.now()
    moderation.save()

    moderation.listing.is_published = True
    moderation.listing.save(update_fields=['is_published', 'updated_at'])
    return moderation


@transaction.atomic
def reject_property_moderation(
    *,
    moderation: PropertyModeration,
    reviewer: User,
    reason: str = '',
) -> PropertyModeration:
    """Reject a property moderation record and unpublish its listing."""
    moderation.status = 'rejected'
    moderation.reason = reason
    moderation.reviewed_by = reviewer
    moderation.reviewed_date = timezone.now()
    moderation.save()

    moderation.listing.is_published = False
    moderation.listing.save(update_fields=['is_published', 'updated_at'])
    return moderation


@transaction.atomic
def flag_property_moderation(
    *,
    moderation: PropertyModeration,
    reviewer: User,
    reason: str = '',
) -> PropertyModeration:
    """Flag a property moderation record for high-priority review."""
    moderation.status = 'flagged'
    moderation.reason = reason
    moderation.reviewed_by = reviewer
    moderation.reviewed_date = timezone.now()
    moderation.priority = 'high'
    moderation.save()
    return moderation
