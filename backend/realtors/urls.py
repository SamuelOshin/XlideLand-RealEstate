from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import RealtorViewSet

app_name = 'realtors'

router = DefaultRouter()
router.register(r'', RealtorViewSet, basename='realtor')

urlpatterns = [
    path('', include(router.urls)),
]
