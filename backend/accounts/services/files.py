from typing import Any
from uuid import UUID

from django.contrib.auth.models import User
from django.db import transaction

from ..models import FileUpload, FileUploadSession, UserProfile


@transaction.atomic
def store_uploaded_file_metadata(user: User, data: dict[str, Any]) -> FileUpload:
    """Persist file upload metadata and sync avatar URL on UserProfile when applicable."""
    file_upload = FileUpload.objects.create(
        user=user,
        file_name=data.get('file_name'),
        original_name=data.get('original_name'),
        file_type=data.get('file_type'),
        mime_type=data.get('mime_type'),
        file_size=int(data.get('file_size', 0)),
        blob_url=data.get('blob_url'),
        blob_key=data.get('blob_key'),
        category=data.get('category', ''),
        property_id=data.get('property_id', ''),
        listing_id=data.get('listing_id') if data.get('listing_id') else None,
    )

    if data.get('file_type') == 'avatar':
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.avatar = data.get('blob_url')
        profile.save()

    return file_upload


def soft_delete_user_file(user: User, file_id: UUID) -> FileUpload:
    """Soft-delete a file owned by the given user."""
    file_obj = FileUpload.objects.get(id=file_id, user=user)
    file_obj.soft_delete()
    return file_obj


def create_file_upload_session(user: User, data: dict[str, Any]) -> FileUploadSession:
    """Create a bulk upload tracking session for the user."""
    return FileUploadSession.objects.create(
        user=user,
        session_name=data.get('session_name', ''),
        upload_type=data.get('upload_type'),
        total_files=int(data.get('total_files', 0)),
        property_id=data.get('property_id', ''),
        listing_id=data.get('listing_id') if data.get('listing_id') else None,
    )


def get_file_upload_session(user: User, session_id: UUID) -> FileUploadSession:
    """Retrieve an upload session owned by the user."""
    return FileUploadSession.objects.get(id=session_id, user=user)
