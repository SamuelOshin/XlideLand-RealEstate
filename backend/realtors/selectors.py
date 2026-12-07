from django.db.models import QuerySet

from .models import Realtor


def _parse_optional_bool(raw: str | None) -> bool | None:
    if raw is None or raw.strip() == '':
        return None
    lowered = raw.strip().lower()
    if lowered in ('true', '1', 'yes'):
        return True
    if lowered in ('false', '0', 'no'):
        return False
    return None


def get_realtors_queryset(
    *,
    user_id: str | None = None,
    is_mvp: str | None = None,
    is_active: str | None = None,
) -> QuerySet[Realtor]:
    """Return filtered realtors queryset supporting ?user_id=, ?is_mvp=, and ?is_active=."""
    queryset = Realtor.objects.select_related('user').order_by('-hire_date', '-id')

    if user_id is not None and str(user_id).strip() != '':
        try:
            uid = int(user_id)
        except (TypeError, ValueError):
            return Realtor.objects.none()
        if uid <= 0 or uid > 2_147_483_647:
            return Realtor.objects.none()
        queryset = queryset.filter(user_id=uid)

    mvp_bool = _parse_optional_bool(is_mvp)
    if mvp_bool is not None:
        queryset = queryset.filter(is_mvp=mvp_bool)

    active_bool = _parse_optional_bool(is_active)
    if active_bool is not None:
        queryset = queryset.filter(is_active=active_bool)

    return queryset


def get_mvp_realtors() -> QuerySet[Realtor]:
    """Return MVP realtors ordered newest-hired first."""
    return Realtor.objects.select_related('user').filter(is_mvp=True).order_by('-hire_date', '-id')
