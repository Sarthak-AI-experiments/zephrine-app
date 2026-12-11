# server/app/api/middleware/logging_middleware.py

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
import uuid
from ...main_tool.utils.logger import logger
import time


class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Add request ID
        request.state.request_id = str(uuid.uuid4())
        
        # Get user ID from request if available
        user_id = request.session.get('user_id') if hasattr(request, 'session') else None
        
        # Log request
        await logger.log_request(request, user_id)
        
        start_time = time.time()
        
        try:
            response = await call_next(request)
            
            # Log response
            process_time = time.time() - start_time
            logger.info(
                f"Request completed",
                extra={
                    'request_id': request.state.request_id,
                    'status_code': response.status_code,
                    'process_time': f"{process_time:.3f}s"
                }
            )
            
            return response
            
        except Exception as e:
            # Log error
            process_time = time.time() - start_time
            logger.error(
                f"Request failed",
                exc_info=e,
                extra={
                    'request_id': request.state.request_id,
                    'process_time': f"{process_time:.3f}s"
                }
            )
            raise