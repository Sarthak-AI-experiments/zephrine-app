from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from fastapi_sso.sso.google import GoogleSSO
from sqlalchemy.orm import Session
from sqlalchemy.future import select
from datetime import datetime
from ....core.auth.authentication import create_access_token, SESSION_COOKIE_NAME, FRONTEND_URL
from ....database.db import get_session
from .login import create_refresh_token
from ....database.models import User
from pathlib import Path
from dotenv import load_dotenv
import os
from ....config import settings
import uuid
from ....main_tool.utils import logger

# Load environment variables
# env_path = Path(__file__).parent.parent.parent.parent.parent.parent / '.env'
router = APIRouter(prefix="/auth", tags=["auth"])

google_sso = GoogleSSO(
    client_id=settings.GOOGLE_CLIENT_ID,
    client_secret=settings.GOOGLE_CLIENT_SECRET,
    redirect_uri=settings.GOOGLE_REDIRECT_URI,
    allow_insecure_http=True,
)

@router.get("/login/google")
async def google_login():
    """Initiates Google SSO login process"""
    try:
        return await google_sso.get_login_redirect()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to initiate Google login: {str(e)}")

async def generate_unique_username(base_username: str, db: Session) -> str:
    """Generate a unique username by appending a number if necessary"""
    username = base_username
    counter = 1
    
    while True:
        # Check if username exists
        result = await db.execute(select(User).where(User.username == username))
        if not result.scalars().first():
            return username
        
        # If username exists, append counter
        username = f"{base_username}_{counter}"
        counter += 1

@router.get("/google/callback")
async def google_callback(request: Request, db: Session = Depends(get_session)):
    """Handles the Google SSO callback"""
    try:
        print(f"Callback URL: {request.url}")  # Debug: print the full URL
        user = await google_sso.verify_and_process(request)
        if not user or not user.email:
            raise HTTPException(status_code=400, detail="Failed to get user info from Google")
        stmt = select(User).where(
            User.email == user.email,
            User.provider == "google"
        )
        print(f"USER: {user}")  # Debug: print the full URL

        result = await db.execute(stmt)
        db_user = result.scalars().first()
        
        if not db_user:
            # Generate base username from display name or email
            base_username = user.display_name or user.email.split('@')[0]
            
            # Get a unique username
            username = await generate_unique_username(base_username, db)
            
            # Create new user
            db_user = User(
                email=user.email,
                username=username,
                provider="google",
                password_hash="",  
                role="non_subscribed",  
                is_active=True,
                is_verified=True,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            try:
                db.add(db_user)
                await db.commit()
                await db.refresh(db_user)
            except Exception as e:
                await db.rollback()
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to create user: {str(e)}"
                )
        print(f"db_user: {db_user}") 

        # Create access and refresh tokens
        access_token, access_exp = create_access_token(
            username=db_user.username,
            provider="google"
        )
        refresh_token, refresh_exp = create_refresh_token(
            username=db_user.username,
            provider="google"
        )
        
        recipes_url = f"{settings.FRONTEND_URL}/recipes/my_recipes?accessToken={access_token}&refreshToken={refresh_token}"
        print("recipes_url",recipes_url)
        response = RedirectResponse(
            url=recipes_url,
            status_code=303,  # Using 303 to ensure redirect happens with GET
            headers={
                "Authorization": f"Bearer {access_token}"
            }
        )
        response.set_cookie(
            key=SESSION_COOKIE_NAME,
            value=access_token,
            domain=FRONTEND_URL.replace('https://', '').replace('http://', ''),
            httponly=True,
            secure=True,
            samesite="lax",
            max_age=3600  # 1 hour
        )

        response.set_cookie(
            key="refresh_token",
            value=refresh_token,
            domain=FRONTEND_URL.replace('https://', '').replace('http://', ''),
            httponly=True,
            secure=True,
            samesite="lax",
            max_age=7 * 24 * 3600  # 7 days
        )
        print("response",response)

        return response
                
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process Google callback: {str(e)}"
        )
