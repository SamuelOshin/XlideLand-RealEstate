from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


class Realtor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    name = models.CharField(max_length=200)
    title = models.CharField(max_length=100, default='Real Estate Agent')
    photo = models.ImageField(upload_to='photos/%Y/%m/%d/')
    description = models.TextField(blank=True)
    bio = models.TextField(blank=True)
    phone = models.CharField(max_length=20)
    email = models.CharField(max_length=50)

    # Professional Information
    license_number = models.CharField(max_length=50, blank=True)
    years_experience = models.IntegerField(default=0)
    total_sales_count = models.IntegerField(default=0)
    total_sales_volume = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Social Media and Website
    website = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    facebook_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)

    # Ratings and Reviews
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.0)
    total_reviews = models.IntegerField(default=0)

    # Languages Spoken
    languages = models.CharField(max_length=200, default='English')

    # Specializations
    specializations = models.TextField(blank=True, help_text="Comma-separated specializations")

    # System fields
    is_mvp = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    hire_date = models.DateTimeField(default=timezone.now, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name
