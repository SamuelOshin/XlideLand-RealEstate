from django.contrib.auth.models import User
from rest_framework import filters, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from listings.models import Listing

from ..models import (
    Conversation,
    Document,
    Notification,
    PropertyAlert,
    Tour,
    UserActivity,
    UserFavorite,
    UserProfile,
)
from ..selectors import get_admin_user_stats
from ..serializers import (
    AdminUserManagementSerializer,
    ConversationSerializer,
    DocumentSerializer,
    MessageSerializer,
    NotificationSerializer,
    PropertyAlertSerializer,
    TourSerializer,
    UserActivitySerializer,
    UserFavoriteSerializer,
    UserProfileSerializer,
)
from ..services.messaging import (
    cancel_tour,
    get_conversation_messages_and_mark_read,
    record_tour_scheduled,
    send_conversation_message,
    start_or_get_conversation,
)


class UserProfileViewSet(ModelViewSet):
    """ViewSet for managing user profiles."""
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_staff:
            return UserProfile.objects.all()
        return UserProfile.objects.filter(user=self.request.user)

    def get_object(self):
        if self.action in ['retrieve', 'update', 'partial_update']:
            profile, _ = UserProfile.objects.get_or_create(user=self.request.user)
            return profile
        return super().get_object()


class UserFavoriteViewSet(ModelViewSet):
    """ViewSet for managing user favorites."""
    serializer_class = UserFavoriteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = UserFavorite.objects.filter(user=self.request.user).select_related(
            'listing'
        ).order_by('-created_at', '-pk')
        listing_id = self.request.query_params.get('listing_id')
        if listing_id is not None:
            queryset = queryset.filter(listing_id=listing_id) if listing_id.isdigit() else queryset.none()
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        listing_id = serializer.validated_data['listing_id']

        existing = self.get_queryset().filter(listing_id=listing_id).first()
        if existing:
            return Response(self.get_serializer(existing).data, status=status.HTTP_200_OK)

        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def perform_create(self, serializer):
        favorite = serializer.save(user=self.request.user)
        UserActivity.objects.create(
            user=self.request.user,
            activity_type='property_saved',
            description=f'Added property "{favorite.listing.title}" to favorites',
        )

    def perform_destroy(self, instance):
        UserActivity.objects.create(
            user=self.request.user,
            activity_type='property_removed',
            description=f'Removed property "{instance.listing.title}" from favorites',
        )
        instance.delete()


class TourViewSet(ModelViewSet):
    """ViewSet for managing property tours."""
    serializer_class = TourSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['listing__title', 'notes']
    ordering_fields = ['date', 'created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        queryset = Tour.objects.filter(user=self.request.user)
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset

    def perform_create(self, serializer):
        tour = serializer.save(user=self.request.user)
        record_tour_scheduled(self.request.user, tour)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel a pending or confirmed tour."""
        tour = self.get_object()
        if cancel_tour(request.user, tour):
            return Response({'message': 'Tour cancelled successfully'})
        return Response(
            {'error': 'Cannot cancel tour in current status'},
            status=status.HTTP_400_BAD_REQUEST,
        )


class ConversationViewSet(ReadOnlyModelViewSet):
    """ViewSet for managing conversations."""
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Conversation.objects.filter(participants=self.request.user).distinct()

    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Get messages for a conversation and mark incoming messages read."""
        conversation = self.get_object()
        messages = get_conversation_messages_and_mark_read(request.user, conversation)
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def send_message(self, request, pk=None):
        """Send a message in a conversation."""
        conversation = self.get_object()
        content = request.data.get('content')
        if not content:
            return Response(
                {'error': 'Message content is required'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        message = send_conversation_message(request.user, conversation, content)
        serializer = MessageSerializer(message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def start_conversation(request):
    """Start a new conversation with another user about a property."""
    other_user_id = request.data.get('other_user_id')
    property_id = request.data.get('property_id')
    initial_message = request.data.get('message')

    if not other_user_id:
        return Response(
            {'error': 'Other user ID is required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        other_user_id_int = int(other_user_id)
        property_id_int = int(property_id) if property_id is not None and property_id != '' else None
    except (ValueError, TypeError):
        return Response(
            {'error': 'Invalid user or property ID'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if other_user_id_int == request.user.id:
        return Response(
            {'error': 'Cannot start a conversation with yourself'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        other_user = User.objects.get(id=other_user_id_int)
        property_obj = Listing.objects.get(id=property_id_int) if property_id_int is not None else None
    except (User.DoesNotExist, Listing.DoesNotExist):
        return Response(
            {'error': 'User or property not found'},
            status=status.HTTP_404_NOT_FOUND,
        )

    conversation, created = start_or_get_conversation(
        request.user,
        other_user,
        property_obj=property_obj,
        initial_message=initial_message,
    )
    serializer = ConversationSerializer(conversation, context={'request': request})
    return Response(
        serializer.data,
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )


class NotificationViewSet(ModelViewSet):
    """ViewSet for managing notifications."""
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')

    @action(detail=True, methods=['post'])
    def mark_as_read(self, request, pk=None):
        """Mark notification as read."""
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response({'message': 'Notification marked as read'})

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """Mark all notifications as read."""
        self.get_queryset().update(is_read=True)
        return Response({'message': 'All notifications marked as read'})


class PropertyAlertViewSet(ModelViewSet):
    """ViewSet for managing property alerts."""
    serializer_class = PropertyAlertSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PropertyAlert.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        alert = serializer.save(user=self.request.user)
        UserActivity.objects.create(
            user=self.request.user,
            activity_type='alert_created',
            description=f'Created property alert: {alert.name}',
        )

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        """Toggle alert active status."""
        alert = self.get_object()
        alert.is_active = not alert.is_active
        alert.save()

        status_text = 'activated' if alert.is_active else 'deactivated'
        UserActivity.objects.create(
            user=request.user,
            activity_type='alert_updated',
            description=f'Alert "{alert.name}" {status_text}',
        )
        return Response({
            'message': f'Alert {status_text} successfully',
            'is_active': alert.is_active,
        })


class DocumentViewSet(ModelViewSet):
    """ViewSet for managing user documents."""
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        document = serializer.save(user=self.request.user)
        UserActivity.objects.create(
            user=self.request.user,
            activity_type='document_uploaded',
            description=f'Uploaded document: {document.name}',
        )


class UserActivityViewSet(ReadOnlyModelViewSet):
    """ReadOnly ViewSet for user activities."""
    serializer_class = UserActivitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return UserActivity.objects.filter(user=self.request.user).order_by('-created_at')


class AdminUserManagementViewSet(ModelViewSet):
    """Admin-only ViewSet for managing all users."""
    serializer_class = AdminUserManagementSerializer
    permission_classes = [IsAdminUser]
    queryset = User.objects.select_related('profile').all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering_fields = ['date_joined', 'last_login']
    ordering = ['-date_joined']

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        """Toggle user active status."""
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        return Response({
            'message': f'User {"activated" if user.is_active else "deactivated"} successfully',
            'is_active': user.is_active,
        })

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get user management statistics."""
        return Response(get_admin_user_stats())
