from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ListingViewSet, PropertyModerationViewSet

app_name = 'listings'

router = DefaultRouter()
router.register(r'admin/moderation', PropertyModerationViewSet, basename='moderation')
router.register(r'', ListingViewSet, basename='listing')

urlpatterns = [
    path('', include(router.urls)),
]
