from datetime import timedelta

from django.db import models
from django.db.models import Count
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from .models import Contact
from .serializers import ContactSerializer, ContactUpdateSerializer


class ContactListAPIView(generics.ListAPIView):
    """
    List all contacts for staff administrators
    """
    queryset = Contact.objects.all().order_by('-contact_date')
    serializer_class = ContactSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get_queryset(self):
        """Filter contacts based on query parameters"""
        queryset = super().get_queryset()

        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        # Filter by contact type
        contact_type_filter = self.request.query_params.get('contact_type')
        if contact_type_filter:
            queryset = queryset.filter(contact_type=contact_type_filter)

        # Search by name or email
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                models.Q(name__icontains=search) |
                models.Q(email__icontains=search)
            )

        return queryset


class ContactDetailAPIView(generics.RetrieveUpdateAPIView):
    """
    Retrieve and update a specific contact for staff administrators
    """
    queryset = Contact.objects.all()
    serializer_class = ContactSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]
    lookup_field = 'id'

    def get_serializer_class(self):
        """Use different serializer for updates"""
        if self.request.method in ['PUT', 'PATCH']:
            return ContactUpdateSerializer
        return ContactSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_contacts(request):
    """
    Get contacts for the current user
    """
    try:
        contacts = Contact.objects.filter(user_id=request.user.id).order_by('-contact_date')
        serializer = ContactSerializer(contacts, many=True)
        return Response(serializer.data)
    except Exception:
        return Response(
            {'error': 'Failed to fetch user contacts'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def contact_stats(request):
    """
    Get contact statistics for admin dashboard
    """
    try:
        total_contacts = Contact.objects.count()
        new_contacts = Contact.objects.filter(status='new').count()
        today = timezone.localdate()
        this_week = today - timedelta(days=7)

        status_stats = Contact.objects.values('status').annotate(count=Count('id'))
        recent_contacts = Contact.objects.filter(
            contact_date__gte=this_week
        ).count()

        return Response({
            'total_contacts': total_contacts,
            'new_contacts': new_contacts,
            'recent_contacts': recent_contacts,
            'status_breakdown': list(status_stats),
        })
    except Exception:
        return Response(
            {'error': 'Failed to fetch contact stats'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
