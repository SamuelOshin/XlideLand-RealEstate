import logging

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from ..models import FileUpload, FileUploadSession
from ..selectors import (
    get_property_images_page,
    get_user_avatar_file,
    get_user_files as select_user_files,
)
from ..serializers import FileUploadSerializer
from ..services.files import (
    create_file_upload_session,
    get_file_upload_session,
    soft_delete_user_file,
    store_uploaded_file_metadata,
)

logger = logging.getLogger(__name__)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def store_file_metadata(request):
    """Store file metadata after successful Vercel Blob upload."""
    try:
        file_upload = store_uploaded_file_metadata(request.user, request.data)
        serializer = FileUploadSerializer(file_upload)
        return Response(
            {
                'success': True,
                'file': serializer.data,
                'message': 'File metadata stored successfully',
            },
            status=status.HTTP_201_CREATED,
        )
    except ValueError as exc:
        return Response(
            {'success': False, 'error': str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )
    except Exception as exc:
        logger.error("Error storing file metadata: %s", exc)
        return Response(
            {'success': False, 'error': 'Failed to store file metadata'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_avatar(request):
    """Get the user's current avatar from uploaded files."""
    try:
        avatar_file = get_user_avatar_file(request.user)
        if avatar_file:
            return Response({
                'avatar_url': avatar_file.blob_url,
                'has_avatar': True,
                'uploaded_at': avatar_file.uploaded_at,
                'file_size': avatar_file.file_size,
            })
        return Response({'avatar_url': None, 'has_avatar': False})
    except Exception as exc:
        logger.error("Error fetching user avatar: %s", exc)
        return Response({'error': 'Failed to fetch avatar'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_files(request):
    """Get all files uploaded by the user with optional filtering."""
    try:
        file_type = request.GET.get('file_type')
        category = request.GET.get('category')
        queryset = select_user_files(request.user, file_type=file_type, category=category)
        files = FileUploadSerializer(queryset, many=True).data
        return Response({
            'files': files,
            'count': len(files),
            'filters': {
                'file_type': file_type,
                'category': category,
            },
        })
    except Exception as exc:
        logger.error("Error fetching user files: %s", exc)
        return Response({'error': 'Failed to fetch files'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_property_images(request, property_id):
    """Get all images for a specific property with pagination."""
    try:
        page = int(request.GET.get('page', 1))
        limit = int(request.GET.get('limit', 10))
        payload = get_property_images_page(property_id, page=page, limit=limit)
        return Response(payload)
    except ValueError:
        return Response({'error': 'Invalid pagination parameters'}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        logger.error("Error fetching property images: %s", exc)
        return Response({'error': 'Failed to fetch property images'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_user_file(request, file_id):
    """Soft-delete a user's uploaded file."""
    try:
        soft_delete_user_file(request.user, file_id)
        return Response({'success': True, 'message': 'File marked as deleted'})
    except FileUpload.DoesNotExist:
        return Response({'error': 'File not found'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as exc:
        logger.error("Error deleting file: %s", exc)
        return Response({'error': 'Failed to delete file'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_upload_session(request):
    """Create a file upload session for bulk operations."""
    try:
        session = create_file_upload_session(request.user, request.data)
        return Response(
            {
                'success': True,
                'session_id': str(session.id),
                'message': 'Upload session created successfully',
            },
            status=status.HTTP_201_CREATED,
        )
    except ValueError as exc:
        return Response(
            {'success': False, 'error': str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )
    except Exception as exc:
        logger.error("Error creating upload session: %s", exc)
        return Response(
            {'success': False, 'error': 'Failed to create upload session'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_upload_session(request, session_id):
    """Get upload session details."""
    try:
        session = get_file_upload_session(request.user, session_id)
        return Response({
            'success': True,
            'session': {
                'id': str(session.id),
                'session_name': session.session_name,
                'upload_type': session.upload_type,
                'total_files': session.total_files,
                'uploaded_files': session.uploaded_files,
                'failed_files': session.failed_files,
                'session_status': session.session_status,
                'property_id': session.property_id,
                'created_at': session.created_at,
                'updated_at': session.updated_at,
            },
        })
    except FileUploadSession.DoesNotExist:
        return Response(
            {'success': False, 'error': 'Upload session not found'},
            status=status.HTTP_404_NOT_FOUND,
        )
