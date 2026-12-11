import secrets
from fastapi import FastAPI, Depends
import uvicorn
import secrets
from contextlib import asynccontextmanager
from .database.db import init_db, get_session
from starlette.middleware.sessions import SessionMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi import HTTPException
from fastapi import status
import os

# from .api.endpoints.recipe import router as recipe_router
from .api.endpoints.recipe_new import router as recipe_new_router
from .api.endpoints.get_recipe import router as get_recipe_router
from .api.endpoints.create_user import router as create_user_router
from .api.endpoints.model_parameters import router as get_model_params_router
from .api.endpoints.config import router as config_params_router
from .api.endpoints.recipe_operations import router as recipe_operations_router
from .main_tool.new_utils.error_classes import APIError
from .api.endpoints.post_models import router as post_models_router
from .api.endpoints.get_backtest_results import router as get_backtest_result_router
from .api.endpoints.update_recipe import router as update_recipe_router
from .api.endpoints.export_recipe import router as export_recipe_router
from .api.endpoints.duplicate_recipe import router as duplicate_recipe_router
from .api.endpoints.recipe_estimate import router as recipe_estimate_router
from .api.endpoints.feature_validation import router as feature_validation_router
from .api.endpoints.hyperparameters_ranges import router as hyperparameters_ranges_router
from .api.endpoints.admin_routes import router as admin_router
from .api.endpoints.auth import google
from .api.endpoints.auth import login
from .api.endpoints.auth import reset_password
from .core.auth.authentication import get_current_user

#
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def life_span(app: FastAPI):
    print("Server Started")
    await init_db()
    yield
    print("Server Stopped")

version = "v1"
from .config import settings as _settings
app = FastAPI(title=_settings.APP_NAME, lifespan=life_span)

# Add session middleware with secure configuration
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv("SECRET_KEY", secrets.token_hex(32)),
    session_cookie=os.getenv("SESSION_COOKIE_NAME", "session_token"),
    max_age=86400,  # 24 hours
    same_site="lax",  # Protect against CSRF
    https_only=True  # Only send cookie over HTTPS
)

# Allow frontend to make API requests
origins = [
    "*",  # React frontend URL
]

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
# app.add_middleware(LoggingMiddleware)


# Include the SSO router
app.include_router(google.router)
app.include_router(login.router)
app.include_router(reset_password.router)

# Example protected route
@app.get("/protected")
async def protected_route(current_user = Depends(get_current_user)):
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    return {"message": "This is a protected route", "user": current_user.username}

# app.include_router(recipe_router)
app.include_router(recipe_new_router)
app.include_router(get_recipe_router)
app.include_router(create_user_router)
app.include_router(get_model_params_router)
app.include_router(config_params_router)
app.include_router(recipe_operations_router)
app.include_router(post_models_router)
app.include_router(get_backtest_result_router)
app.include_router(update_recipe_router)
app.include_router(export_recipe_router)
app.include_router(duplicate_recipe_router)
app.include_router(hyperparameters_ranges_router)
app.include_router(recipe_estimate_router)
app.include_router(feature_validation_router)
app.include_router(admin_router)




@app.get("/")
def health_check():
    return {"Message": "Hello world"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
