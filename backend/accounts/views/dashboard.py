from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from ..models import UserActivity
from ..selectors import (
    get_dashboard_stats,
    get_user_analytics,
    get_user_realtor_profile,
    search_other_users,
)
from ..serializers import UserSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """Get comprehensive dashboard statistics."""
    return Response(get_dashboard_stats(request.user))


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_analytics(request):
    """Get detailed user analytics and insights."""
    try:
        days = int(request.GET.get('days', 30))
    except (TypeError, ValueError):
        return Response({'error': 'Invalid days parameter'}, status=status.HTTP_400_BAD_REQUEST)
    if days < 1 or days > 3650:
        return Response({'error': 'Invalid days parameter'}, status=status.HTTP_400_BAD_REQUEST)
    return Response(get_user_analytics(request.user, days=days))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def log_user_activity(request):
    """Log a user activity."""
    activity_type = request.data.get('activity_type')
    description = request.data.get('description', '')

    if not activity_type:
        return Response(
            {'error': 'Activity type is required'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    UserActivity.objects.create(
        user=request.user,
        activity_type=activity_type,
        description=description,
    )
    return Response({'message': 'Activity logged successfully'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_users(request):
    """Search for users (for messaging, etc.)."""
    query = request.GET.get('q', '')
    if len(query) < 2:
        return Response(
            {'error': 'Query must be at least 2 characters'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    users = search_other_users(request.user, query)
    serializer = UserSerializer(users, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_realtor_info(request):
    """Get the current user's realtor information if they are a seller."""
    realtor = get_user_realtor_profile(request.user)
    if realtor is None:
        return Response(
            {'error': 'No realtor profile found for this user'},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response({
        'realtor_id': realtor.id,
        'name': realtor.name,
        'title': realtor.title,
        'email': realtor.email,
        'phone': realtor.phone,
        'is_active': realtor.is_active,
    })
