from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsListingOwnerOrAdmin(BasePermission):
    """
    Allow read-only access to anyone; restrict writes on a Listing
    to staff administrators or the owning Realtor's linked User.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_staff:
            return True
        realtor = getattr(obj, 'realtor', None)
        return bool(realtor and realtor.user_id == request.user.id)


class IsRealtorSelfOrAdmin(BasePermission):
    """
    Allow read-only access to anyone; restrict updates on a Realtor
    to staff administrators or the Realtor's own linked User.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_staff:
            return True
        return obj.user_id == request.user.id


class IsRealtorUserOrAdmin(BasePermission):
    """
    Allow access only to staff administrators or authenticated users
    with an active linked Realtor profile.
    """

    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated):
            return False
        if user.is_staff:
            return True
        from realtors.models import Realtor
        return Realtor.objects.filter(user=user, is_active=True).exists()
