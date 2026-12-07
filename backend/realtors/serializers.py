from django.contrib.auth.models import User
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email as django_validate_email
from rest_framework import serializers

from .models import Realtor


def _validate_unique_realtor_email(value: str, instance: Realtor | None = None) -> str:
    cleaned = (value or '').strip()
    if not cleaned:
        raise serializers.ValidationError("Email is required")
    try:
        django_validate_email(cleaned)
    except DjangoValidationError as exc:
        raise serializers.ValidationError("Enter a valid email address") from exc
    qs = Realtor.objects.filter(email__iexact=cleaned)
    if instance is not None:
        qs = qs.exclude(pk=instance.pk)
    if qs.exists():
        raise serializers.ValidationError("A realtor with this email already exists")
    return cleaned


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model embedded on Realtor."""

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
        read_only_fields = ('id', 'username')


class RealtorSerializer(serializers.ModelSerializer):
    """Detailed serializer for Realtor model."""
    user = UserSerializer(read_only=True)
    experience_display = serializers.SerializerMethodField()
    total_sales_display = serializers.SerializerMethodField()

    class Meta:
        model = Realtor
        fields = [
            'id', 'user', 'name', 'title', 'photo', 'description', 'bio',
            'phone', 'email', 'license_number', 'years_experience',
            'total_sales_count', 'total_sales_volume', 'website',
            'linkedin_url', 'facebook_url', 'instagram_url', 'average_rating',
            'total_reviews', 'languages', 'specializations', 'is_mvp',
            'is_active', 'hire_date', 'experience_display', 'total_sales_display',
        ]
        read_only_fields = (
            'id', 'hire_date', 'average_rating', 'total_reviews',
            'experience_display', 'total_sales_display',
        )

    def get_experience_display(self, obj):
        if obj.years_experience > 0:
            return f"{obj.years_experience}+ Years"
        return "New Agent"

    def get_total_sales_display(self, obj):
        if obj.total_sales_volume > 1000000:
            return f"${obj.total_sales_volume / 1000000:.1f}M+"
        if obj.total_sales_volume > 0:
            return f"${obj.total_sales_volume:,.0f}"
        return "New Agent"


class RealtorListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for realtor lists."""
    user = UserSerializer(read_only=True)

    class Meta:
        model = Realtor
        fields = ['id', 'user', 'name', 'photo', 'phone', 'email', 'is_mvp']


class RealtorCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a new realtor."""

    class Meta:
        model = Realtor
        fields = ['id', 'name', 'title', 'photo', 'description', 'bio', 'phone', 'email', 'is_mvp']
        read_only_fields = ['id']

    def validate_email(self, value):
        return _validate_unique_realtor_email(value, instance=self.instance)


class RealtorUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating an existing realtor profile."""

    class Meta:
        model = Realtor
        fields = [
            'name', 'title', 'photo', 'description', 'bio', 'phone', 'email',
            'license_number', 'years_experience', 'website', 'linkedin_url',
            'facebook_url', 'instagram_url', 'languages', 'specializations',
            'is_mvp', 'is_active',
        ]
        extra_kwargs = {
            'photo': {'required': False},
            'years_experience': {'min_value': 0},
        }

    def validate_email(self, value):
        return _validate_unique_realtor_email(value, instance=self.instance)
