from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from .selectors import get_contact_stats, get_contacts_queryset, get_user_contacts_queryset
from .serializers import ContactSerializer, ContactUpdateSerializer
from .services import create_contact_inquiry


class ContactViewSet(ModelViewSet):
    """ViewSet for contact inquiries and staff contact management."""
    lookup_field = 'id'
    lookup_value_regex = r'\d+'

    def get_queryset(self):
        if self.action in ('list', 'list_contacts'):
            params = self.request.query_params
            return get_contacts_queryset(
                status_filter=params.get('status'),
                contact_type=params.get('contact_type'),
                search=params.get('search'),
            )
        return get_contacts_queryset()

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        if self.action == 'user_contacts':
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminUser()]

    def get_serializer_class(self):
        if self.action in ('update', 'partial_update'):
            return ContactUpdateSerializer
        return ContactSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'status': 'error', 'errors': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user_id = request.user.id if request.user.is_authenticated else None
        contact = create_contact_inquiry(serializer=serializer, user_id=user_id)
        return Response(
            {
                'status': 'success',
                'message': 'Contact form submitted successfully',
                'contact_id': contact.id,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=False,
        methods=['get'],
        url_path='list',
        permission_classes=[IsAuthenticated, IsAdminUser],
    )
    def list_contacts(self, request):
        """Alias for GET /api/contacts/list/ used by admin dashboard."""
        return self.list(request)

    @action(
        detail=False,
        methods=['get'],
        url_path='user',
        permission_classes=[IsAuthenticated],
    )
    def user_contacts(self, request):
        """Return contact inquiries for the currently authenticated user."""
        contacts = get_user_contacts_queryset(request.user.id)
        serializer = ContactSerializer(contacts, many=True)
        return Response(serializer.data)

    @action(
        detail=False,
        methods=['get'],
        permission_classes=[IsAuthenticated, IsAdminUser],
    )
    def stats(self, request):
        """Return contact statistics for the admin dashboard."""
        return Response(get_contact_stats())
