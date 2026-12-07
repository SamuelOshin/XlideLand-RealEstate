from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from core.pagination import (
    FeaturedPagination,
    SearchPagination,
    StandardResultsSetPagination,
)
from core.permissions import IsListingOwnerOrAdmin, IsRealtorUserOrAdmin

from .models import PropertyModeration
from .selectors import (
    get_featured_listings_queryset,
    get_listings_queryset_for_action,
)
from .serializers import (
    ListingCreateSerializer,
    ListingListSerializer,
    ListingSerializer,
    ListingUpdateSerializer,
    PropertyModerationActionSerializer,
    PropertyModerationSerializer,
    PropertyModerationUpdateSerializer,
)
from .services import (
    approve_property_moderation,
    create_listing,
    flag_property_moderation,
    reject_property_moderation,
    update_listing,
)


class ListingViewSet(viewsets.ModelViewSet):
    """ViewSet for property listings, featured cascade, and filtered search."""
    lookup_field = 'id'
    lookup_value_regex = r'\d+'
    pagination_class = StandardResultsSetPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['city', 'state', 'bedrooms', 'bathrooms', 'realtor', 'is_featured']
    search_fields = ['title', 'description', 'address', 'city', 'state', 'neighborhood']
    ordering_fields = ['price', 'list_date', 'sqft', 'bedrooms', 'is_featured']
    ordering = ['-list_date', '-id']

    def filter_queryset(self, queryset):
        if self.action in ('list', 'search'):
            return super().filter_queryset(queryset)
        return queryset

    def get_queryset(self):
        return get_listings_queryset_for_action(
            action=self.action,
            user=self.request.user,
            params=self.request.query_params,
        )

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'featured', 'search'):
            return [AllowAny()]
        if self.action == 'create':
            return [IsRealtorUserOrAdmin()]
        return [IsAuthenticated(), IsListingOwnerOrAdmin()]

    def get_serializer_class(self):
        if self.action in ('list', 'featured', 'search'):
            return ListingListSerializer
        if self.action == 'create':
            return ListingCreateSerializer
        if self.action in ('update', 'partial_update'):
            return ListingUpdateSerializer
        return ListingSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        listing = create_listing(actor=request.user, validated_data=serializer.validated_data)
        return Response(
            ListingSerializer(listing, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = update_listing(
            actor=request.user,
            instance=instance,
            validated_data=serializer.validated_data,
        )
        return Response(ListingSerializer(updated, context=self.get_serializer_context()).data)

    @action(
        detail=False,
        methods=['get'],
        pagination_class=FeaturedPagination,
        permission_classes=[AllowAny],
    )
    def featured(self, request):
        """Return featured listings with MVP/latest fallback cascade."""
        queryset = get_featured_listings_queryset()
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = ListingListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = ListingListSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(
        detail=False,
        methods=['get'],
        pagination_class=SearchPagination,
        permission_classes=[AllowAny],
    )
    def search(self, request):
        """Advanced paginated listing search."""
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = ListingListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = ListingListSerializer(queryset, many=True)
        return Response(serializer.data)


class PropertyModerationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Admin-only ViewSet for reviewing and moderating property listings."""
    lookup_field = 'id'
    lookup_value_regex = r'\d+'
    queryset = PropertyModeration.objects.select_related(
        'listing', 'listing__realtor', 'listing__category', 'reviewed_by'
    ).all()
    permission_classes = [IsAuthenticated, IsAdminUser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'priority']
    search_fields = ['listing__title', 'listing__address', 'listing__city']
    ordering_fields = ['submitted_date', 'priority', 'status']
    ordering = ['-priority', '-submitted_date', '-id']

    def filter_queryset(self, queryset):
        if self.action == 'list':
            return super().filter_queryset(queryset)
        return queryset

    def get_serializer_class(self):
        if self.action in ('update', 'partial_update'):
            return PropertyModerationUpdateSerializer
        return PropertyModerationSerializer

    def perform_update(self, serializer):
        serializer.save(reviewed_by=self.request.user)

    @action(detail=True, methods=['post'])
    def approve(self, request, id=None):
        """Approve a property and publish it."""
        moderation = self.get_object()
        approve_property_moderation(moderation=moderation, reviewer=request.user)
        return Response({'message': 'Property approved and published'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def reject(self, request, id=None):
        """Reject a property with reason."""
        moderation = self.get_object()
        serializer = PropertyModerationActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reject_property_moderation(
            moderation=moderation,
            reviewer=request.user,
            reason=serializer.validated_data['reason'],
        )
        return Response({'message': 'Property rejected'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def flag(self, request, id=None):
        """Flag a property for high-priority review."""
        moderation = self.get_object()
        serializer = PropertyModerationActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        flag_property_moderation(
            moderation=moderation,
            reviewer=request.user,
            reason=serializer.validated_data['reason'],
        )
        return Response({'message': 'Property flagged for review'}, status=status.HTTP_200_OK)
