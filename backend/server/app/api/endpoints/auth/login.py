from fastapi import APIRouter, Body, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from sqlalchemy.future import select
from datetime import timedelta, datetime
from ....core.auth.authentication import (
    create_access_token,
    create_refresh_token,
    get_current_user,
    verify_password,
    oauth2_scheme,
    is_token_blacklisted,
    get_token_from_request,
    SECRET_KEY
)
from ....database.db import get_session
from ....database.models import User, BlacklistedToken
from jose import JWTError, jwt
from pydantic import BaseModel, EmailStr
from ....main_tool.new_utils.exceptions import create_error_response

router = APIRouter(prefix="/auth",tags=["auth"])

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class LogoutRequest(BaseModel):
    refresh_token: str

@router.post("/login")
async def login_for_access_token(
    login_data: LoginRequest,
    db: Session = Depends(get_session)
):
    try:
        # Find user by email
        result = await db.execute(select(User).filter(User.email == login_data.email))
        user = result.scalars().first()
        
        if not user or not verify_password(login_data.password, user.password_hash):
            return create_error_response(400, "Incorrect email or password")

        # Create access token with unique identifier
        access_token, access_exp = create_access_token(user.username, user.provider)
        
        # Create refresh token with unique identifier
        refresh_token, refresh_exp = create_refresh_token(user.username, user.provider)

        return {
            "status": "success",
            "message": "Successfully logged in",
            "data": {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "bearer",
                "access_expires": access_exp.isoformat(),
                "refresh_expires": refresh_exp.isoformat(),
                "user": {
                    "username": user.username,
                    "email": user.email,
                    "role": user.role
                }
            }
        }
    except Exception as e:
        return create_error_response(400, "Login failed. Please try again.")

@router.post("/refresh")
async def refresh_token(
    token_request: RefreshTokenRequest,
    db: Session = Depends(get_session)
):
    """Refresh access token using a valid refresh token"""
    try:
        # First check if refresh token is blacklisted
        if await is_token_blacklisted(token_request.refresh_token, db):
            raise HTTPException(
                status_code=401,
                detail="Refresh token has been revoked"
            )

        # Verify refresh token
        try:
            payload = jwt.decode(
                token_request.refresh_token, 
                SECRET_KEY, 
                algorithms=["HS256"]
            )
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Refresh token has expired")
        except jwt.JWTError:
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        
        # Verify it's a refresh token
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
            
        # Check if token has jti
        if not payload.get("jti"):
            raise HTTPException(status_code=401, detail="Invalid token format")

        username = payload.get("username")
        provider = payload.get("provider")
        
        if not username:
            raise HTTPException(status_code=401, detail="Invalid token")

        # Get user from database
        result = await db.execute(
            select(User).where(User.username == username)
        )
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        # Create new access token with unique identifier
        access_token, access_exp = create_access_token(username, provider)
        
        # Create new refresh token with unique identifier
        refresh_token, refresh_exp = create_refresh_token(username, provider)
        
        # Check if token is already blacklisted
        existing_blacklist = await db.execute(
            select(BlacklistedToken).where(BlacklistedToken.token == token_request.refresh_token)
        )
        
        # Only blacklist if not already blacklisted
        if not existing_blacklist.scalar_one_or_none():
            # Blacklist the old refresh token
            old_token_blacklist = BlacklistedToken(
                token=token_request.refresh_token,
                token_type="refresh",
                expires_at=datetime.fromtimestamp(payload.get("exp")) if payload.get("exp") else datetime.utcnow() + timedelta(days=7),
                user_id=user.id
            )
            db.add(old_token_blacklist)
            await db.commit()

        return {
            "status": "success",
            "message": "Token refreshed successfully",
            "data": {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "bearer",
                "access_expires": access_exp.isoformat(),
                "refresh_expires": refresh_exp.isoformat()
            }
        }

    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=401, detail=str(e))

@router.post("/logout")
async def logout(
    logout_data: LogoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
    token: str = Depends(get_token_from_request)
):
    """Logout user by blacklisting their tokens"""
    try:
        # Check if refresh token is already blacklisted
        existing_blacklist = await db.execute(
            select(BlacklistedToken).where(BlacklistedToken.token == logout_data.refresh_token)
        )
        
        # Only blacklist if not already blacklisted
        if not existing_blacklist.scalar_one_or_none():
            # Verify and decode refresh token to get expiration
            try:
                payload = jwt.decode(
                    logout_data.refresh_token,
                    SECRET_KEY,
                    algorithms=["HS256"]
                )
                exp = payload.get("exp")
            except (jwt.JWTError, jwt.ExpiredSignatureError):
                exp = None  # If token is invalid or expired, use default expiration

            # Blacklist refresh token
            refresh_blacklist = BlacklistedToken(
                token=logout_data.refresh_token,
                token_type="refresh",
                expires_at=datetime.fromtimestamp(exp) if exp else datetime.utcnow() + timedelta(days=7),
                user_id=current_user.id
            )
            db.add(refresh_blacklist)

        # Also blacklist the current access token
        try:
            payload = jwt.decode(
                token,
                SECRET_KEY,
                algorithms=["HS256"]
            )
            exp = payload.get("exp")
        except (jwt.JWTError, jwt.ExpiredSignatureError):
            exp = None

        access_blacklist = BlacklistedToken(
            token=token,
            token_type="access",
            expires_at=datetime.fromtimestamp(exp) if exp else datetime.utcnow() + timedelta(hours=1),
            user_id=current_user.id
        )
        db.add(access_blacklist)
        await db.commit()

        return {
            "status": "success",
            "message": "Successfully logged out"
        }

    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/users/me")
async def read_users_me(current_user: User = Depends(get_current_user)): # Secured route behind JWT
    """Get the current logged-in user's details."""
    return current_user