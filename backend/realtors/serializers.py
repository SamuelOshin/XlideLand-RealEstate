from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Realtor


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
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError("Email is required")
        qs = Realtor.objects.filter(email__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A realtor with this email already exists")
        return cleaned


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
        }

    def validate_email(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError("Email is required")
        qs = Realtor.objects.filter(email__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A realtor with this email already exists")
        return cleaned
