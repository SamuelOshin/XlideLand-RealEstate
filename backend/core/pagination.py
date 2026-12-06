from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class StandardResultsSetPagination(PageNumberPagination):
    """
    Shared pagination class matching the frontend's {results, count, pagination} contract.
    """
    page_size = 12
    page_size_query_param = 'limit'
    max_page_size = 100
    page_query_param = 'page'

    def get_paginated_response(self, data):
        return Response({
            'results': data,
            'count': self.page.paginator.count,
            'pagination': {
                'page': self.page.number,
                'limit': self.page.paginator.per_page,
                'total': self.page.paginator.count,
                'pages': self.page.paginator.num_pages,
                'has_next': self.page.has_next(),
                'has_previous': self.page.has_previous(),
                'next_page': self.page.next_page_number() if self.page.has_next() else None,
                'previous_page': self.page.previous_page_number() if self.page.has_previous() else None,
            },
        })


class FeaturedPagination(StandardResultsSetPagination):
    """Pagination for featured property listings."""
    page_size = 6
    max_page_size = 20


class SearchPagination(StandardResultsSetPagination):
    """Pagination for property search results."""
    page_size = 15
    max_page_size = 50
