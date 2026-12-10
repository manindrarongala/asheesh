import os

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import AuthResponse, LoginRequest, RegisterRequest, UserResponse
from ..security import create_access_token, decode_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])

ALLOWED_ADMIN_PHONES = {
    p.strip()
    for p in os.getenv("ADMIN_PHONES", "9515587126,7660818497").split(",")
    if p.strip()
}

ALLOWED_ACCOUNTANT_NUMBERS = {
    n.strip()
    for n in os.getenv("ACCOUNTANT_NUMBERS", "0000011111,1111100000").split(",")
    if n.strip()
}


def _normalize_phone(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    return digits[-10:] if len(digits) > 10 else digits


def get_current_user(
    authorization: str = Header(default=""),
    db: Session = Depends(get_db),
) -> User:
    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header",
        )
    token = authorization.removeprefix("Bearer ").strip()
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    user = db.query(User).filter(User.user_id == int(payload["sub"])).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )
    return user


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    role = payload.role.strip().upper()
    raw_phone = payload.phone.strip()

    if role == "ACCOUNTANT":
        if raw_phone not in ALLOWED_ACCOUNTANT_NUMBERS:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized Accountant number.",
            )
        stored_phone = raw_phone
    else:
        role = "ADMIN"
        normalized_phone = _normalize_phone(raw_phone)
        if normalized_phone not in ALLOWED_ADMIN_PHONES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized phone number. Only registered Admin phone numbers can sign up.",
            )
        stored_phone = normalized_phone

    email_norm = payload.email.strip().lower()
    existing = db.query(User).filter(func.lower(User.email) == email_norm).first()
    if existing and existing.is_active:
        raise HTTPException(status_code=400, detail="Email is already registered")

    if existing:
        existing.name = payload.name.strip()
        existing.phone = stored_phone
        existing.password_hash = hash_password(payload.password)
        existing.role = role
        existing.is_active = True
        user = existing
    else:
        user = User(
            name=payload.name.strip(),
            email=email_norm,
            phone=stored_phone,
            password_hash=hash_password(payload.password),
            role=role,
            is_active=True,
        )
        db.add(user)

    db.commit()
    db.refresh(user)

    token = create_access_token(user.user_id, user.email, user.role)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(
            or_(
                func.lower(User.email) == ident.lower(),
                func.lower(User.name) == ident.lower(),
                User.phone == _normalize_phone(ident),
                User.user_id == int(ident) if ident.isdigit() else False,
            )
        )
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled",
        )

    token = create_access_token(user.user_id, user.email, user.role)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.delete("/accountants", status_code=status.HTTP_200_OK)
def clear_accountants(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin can remove accountant registrations.",
        )
    deleted_count = (
        db.query(User)
        .filter(User.role == "ACCOUNTANT")
        .delete(synchronize_session=False)
    )
    db.commit()
    return {"deleted_count": deleted_count}
