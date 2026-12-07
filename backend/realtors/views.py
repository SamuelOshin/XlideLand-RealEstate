from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from core.permissions import IsRealtorSelfOrAdmin

from .selectors import get_mvp_realtors, get_realtors_queryset
from .serializers import (
    RealtorCreateSerializer,
    RealtorListSerializer,
    RealtorSerializer,
    RealtorUpdateSerializer,
)
from .services import create_realtor_profile, delete_realtor_profile, update_realtor_profile


class RealtorViewSet(ModelViewSet):
    """ViewSet for listing, retrieving, creating, and updating realtors."""
    lookup_field = 'id'
    lookup_value_regex = r'\d+'

    def get_queryset(self):
        if self.action == 'list':
            params = self.request.query_params
            return get_realtors_queryset(
                user_id=params.get('user_id'),
                is_mvp=params.get('is_mvp'),
                is_active=params.get('is_active'),
            )
        return get_realtors_queryset()

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'mvp'):
            return [AllowAny()]
        if self.action in ('create', 'destroy'):
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated(), IsRealtorSelfOrAdmin()]

    def get_serializer_class(self):
        if self.action in ('list', 'mvp'):
            return RealtorListSerializer
        if self.action == 'create':
            return RealtorCreateSerializer
        if self.action in ('update', 'partial_update'):
            return RealtorUpdateSerializer
        return RealtorSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        realtor = create_realtor_profile(validated_data=serializer.validated_data)
        return Response(
            RealtorSerializer(realtor, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = update_realtor_profile(
            instance=instance,
            validated_data=serializer.validated_data,
            actor=request.user,
        )
        return Response(RealtorSerializer(updated, context=self.get_serializer_context()).data)

    def perform_destroy(self, instance):
        delete_realtor_profile(instance=instance)

    @action(detail=False, methods=['get'], permission_classes=[AllowAny])
    def mvp(self, request):
        """Return MVP realtors."""
        serializer = RealtorListSerializer(
            get_mvp_realtors(),
            many=True,
            context=self.get_serializer_context(),
        )
        return Response(serializer.data)
