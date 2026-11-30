from bson import ObjectId
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError

from app.database import db
from app.utils.security import decode_access_token

_oauth2 = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


async def get_current_user(token: str | None = Depends(_oauth2)) -> dict:
    if not token:
        raise HTTPException(
            status_code=401,
            detail={"detail": "Missing authentication token.", "code": "TOKEN_INVALID"},
        )
    try:
        payload = decode_access_token(token)
    except JWTError:
        raise HTTPException(
            status_code=401,
            detail={"detail": "Invalid or expired token.", "code": "TOKEN_INVALID"},
        )

    user_id: str = payload.get("sub")
    if not user_id or not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=401,
            detail={"detail": "Invalid or expired token.", "code": "TOKEN_INVALID"},
        )

    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(
            status_code=401,
            detail={"detail": "Invalid or expired token.", "code": "TOKEN_INVALID"},
        )

    if not user.get("is_active", True):
        raise HTTPException(
            status_code=403,
            detail={"detail": "Your account has been disabled.", "code": "ACCOUNT_DISABLED"},
        )

    return user


def require_role(*roles: str):
    """
    Dependency factory.
    Usage: current_user: dict = Depends(require_role("NGO"))
    Returns the user dict or raises 403 FORBIDDEN.
    """
    async def _checker(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") not in roles:
            raise HTTPException(
                status_code=403,
                detail={"detail": "You do not have permission to perform this action.", "code": "FORBIDDEN"},
            )
        return user
    return _checker
