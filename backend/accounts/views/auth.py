import logging

from django.contrib.auth.models import User
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from ..serializers import (
    AdminUserRegistrationSerializer,
    CustomTokenObtainPairSerializer,
    PasswordChangeSerializer,
    UserRegistrationSerializer,
    UserSerializer,
    UserUpdateSerializer,
)
from ..services.auth import (
    OAuthError,
    change_user_password,
    link_google_account_to_user,
    login_or_register_google_user,
    unlink_google_account_from_user,
    verify_google_tokens,
)

logger = logging.getLogger(__name__)


class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT token view with additional user data."""
    serializer_class = CustomTokenObtainPairSerializer


class UserRegistrationAPIView(generics.CreateAPIView):
    """Register a new user (public access allowed)."""
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = []

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'user': UserSerializer(user).data,
                'message': 'User registered successfully',
            },
            status=status.HTTP_201_CREATED,
        )


class AdminUserRegistrationAPIView(generics.CreateAPIView):
    """Admin-only endpoint to register new users (including admins)."""
    queryset = User.objects.all()
    serializer_class = AdminUserRegistrationSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'user': UserSerializer(user).data,
                'message': 'User created successfully by admin',
            },
            status=status.HTTP_201_CREATED,
        )


class UserProfileAPIView(generics.RetrieveAPIView):
    """Get current user profile."""
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class UserUpdateAPIView(generics.UpdateAPIView):
    """Update current user profile."""
    serializer_class = UserUpdateSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    """Change the authenticated user's password."""
    serializer = PasswordChangeSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        change_user_password(request.user, serializer.validated_data['new_password'], request=request)
        return Response({'message': 'Password changed successfully'})
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([])
def google_oauth_login(request):
    """Handle Google OAuth2 login/registration."""
    try:
        google_user_data = verify_google_tokens(
            id_token=request.data.get('id_token'),
            access_token=request.data.get('access_token'),
        )
        payload = login_or_register_google_user(google_user_data)
        return Response(payload, status=status.HTTP_200_OK)
    except OAuthError as exc:
        return Response({'error': exc.message}, status=exc.status_code)
    except Exception as exc:
        logger.error("Google OAuth2 login error: %s", exc)
        return Response(
            {'error': 'Internal server error during Google OAuth2 login'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def link_google_account(request):
    """Link a Google account to the authenticated user."""
    try:
        google_user_data = verify_google_tokens(
            id_token=request.data.get('id_token'),
            access_token=request.data.get('access_token'),
        )
        payload = link_google_account_to_user(request.user, google_user_data)
        return Response(payload, status=status.HTTP_200_OK)
    except OAuthError as exc:
        return Response({'error': exc.message}, status=exc.status_code)
    except Exception as exc:
        logger.error("Google account linking error: %s", exc)
        return Response(
            {'error': 'Internal server error during Google account linking'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def unlink_google_account(request):
    """Unlink a Google account from the authenticated user."""
    try:
        payload = unlink_google_account_from_user(request.user)
        return Response(payload, status=status.HTTP_200_OK)
    except OAuthError as exc:
        return Response({'error': exc.message}, status=exc.status_code)
    except Exception as exc:
        logger.error("Google account unlinking error: %s", exc)
        return Response(
            {'error': 'Internal server error during Google account unlinking'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
