from django.urls import path
from django.contrib.auth import views as auth_views

from . import views
from . import views_budget

urlpatterns = [
    # Modern REST API endpoints
    path('', views_budget.ContactCreateAPIView.as_view(), name='contact-create-api'),
    path('list/', views.ContactListAPIView.as_view(), name='contact-list-api'),
    path('<int:id>/', views.ContactDetailAPIView.as_view(), name='contact-detail-api'),
    path('user/', views.user_contacts, name='user-contacts-api'),
    path('stats/', views.contact_stats, name='contact-stats-api'),

    # Password reset endpoints
    path('password_reset/', auth_views.PasswordResetView.as_view(), name='password_reset'),
    path('password_reset/done/', auth_views.PasswordResetDoneView.as_view(), name='password_reset_done'),
    path('reset/<uidb64>/<token>/', auth_views.PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('reset/done/', auth_views.PasswordResetCompleteView.as_view(), name='password_reset_complete'),
]
