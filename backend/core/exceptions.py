import logging

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Central DRF exception handler that preserves standard field-level validation
    responses while ensuring unhandled server errors are logged consistently.
    """
    response = exception_handler(exc, context)
    if response is not None:
        return response

    view = context.get('view')
    view_name = view.__class__.__name__ if view is not None else 'UnknownView'
    logger.exception("Unhandled exception in %s: %s", view_name, exc)
    return Response(
        {'error': 'An unexpected server error occurred.'},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
