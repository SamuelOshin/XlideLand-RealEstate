from typing import Any
from uuid import UUID

from django.contrib.auth.models import User
from django.db import transaction

from ..models import FileUpload, FileUploadSession, UserProfile


def _require_non_empty_str(data: dict[str, Any], field: str) -> str:
    value = data.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f'{field} is required')
    return value.strip()


def _parse_non_negative_int(value: Any, field: str, default: int | None = None) -> int:
    if value is None or value == '':
        if default is not None:
            return default
        raise ValueError(f'{field} is required')
    try:
        parsed = int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f'{field} must be a valid integer') from exc
    if parsed < 0:
        raise ValueError(f'{field} must be non-negative')
    return parsed


@transaction.atomic
def store_uploaded_file_metadata(user: User, data: dict[str, Any]) -> FileUpload:
    """Persist file upload metadata and sync avatar URL on UserProfile when applicable."""
    file_name = _require_non_empty_str(data, 'file_name')
    original_name = _require_non_empty_str(data, 'original_name')
    file_type = _require_non_empty_str(data, 'file_type')
    mime_type = _require_non_empty_str(data, 'mime_type')
    blob_url = _require_non_empty_str(data, 'blob_url')
    blob_key = _require_non_empty_str(data, 'blob_key')
    file_size = _parse_non_negative_int(data.get('file_size', 0), 'file_size', default=0)

    listing_id_raw = data.get('listing_id')
    listing_id = (
        _parse_non_negative_int(listing_id_raw, 'listing_id')
        if listing_id_raw not in (None, '')
        else None
    )

    file_upload = FileUpload.objects.create(
        user=user,
        file_name=file_name,
        original_name=original_name,
        file_type=file_type,
        mime_type=mime_type,
        file_size=file_size,
        blob_url=blob_url,
        blob_key=blob_key,
        category=data.get('category') or '',
        property_id=data.get('property_id') or '',
        listing_id=listing_id,
    )

    if file_type == 'avatar':
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.avatar = blob_url
        profile.save()

    return file_upload


def soft_delete_user_file(user: User, file_id: UUID) -> FileUpload:
    """Soft-delete a file owned by the given user."""
    file_obj = FileUpload.objects.get(id=file_id, user=user)
    file_obj.soft_delete()
    return file_obj


def create_file_upload_session(user: User, data: dict[str, Any]) -> FileUploadSession:
    """Create a bulk upload tracking session for the user."""
    upload_type = _require_non_empty_str(data, 'upload_type')
    total_files = _parse_non_negative_int(data.get('total_files', 0), 'total_files', default=0)

    listing_id_raw = data.get('listing_id')
    listing_id = (
        _parse_non_negative_int(listing_id_raw, 'listing_id')
        if listing_id_raw not in (None, '')
        else None
    )

    return FileUploadSession.objects.create(
        user=user,
        session_name=data.get('session_name') or '',
        upload_type=upload_type,
        total_files=total_files,
        property_id=data.get('property_id') or '',
        listing_id=listing_id,
    )


def get_file_upload_session(user: User, session_id: UUID) -> FileUploadSession:
    """Retrieve an upload session owned by the user."""
    return FileUploadSession.objects.get(id=session_id, user=user)
