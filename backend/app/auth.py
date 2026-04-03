import os
from datetime import datetime, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError
import hashlib
import secrets

# Try bcrypt first, fall back to plaintext for demo (NOT PRODUCTION)
try:
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    _bcrypt_available = True
except Exception:
    _bcrypt_available = False
    pwd_context = None

JWT_SECRET = os.getenv("JWT_SECRET", "changeme")
JWT_ALG = "HS256"
JWT_EXP = int(os.getenv("JWT_EXP", "3600"))


def hash_password(password: str) -> str:
    """Hash password using bcrypt if available, else simple hash for demo."""
    if _bcrypt_available and pwd_context:
        try:
            return pwd_context.hash(password)
        except Exception:
            pass
    # Fallback: simple hash (DEMO ONLY - NOT PRODUCTION SAFE)
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256((password + salt).encode()).hexdigest()
    return f"demo${salt}${hashed}"


def verify_password(plain: str, hashed: str) -> bool:
    """Verify password against hash."""
    if _bcrypt_available and pwd_context and hashed.startswith("$2"):
        try:
            return pwd_context.verify(plain, hashed)
        except Exception:
            pass
    # Fallback: simple hash comparison (DEMO ONLY)
    if hashed.startswith("demo$"):
        _, salt, stored_hash = hashed.split("$")
        computed = hashlib.sha256((plain + salt).encode()).hexdigest()
        return computed == stored_hash
    return False


def create_access_token(subject: str) -> str:
    expire = datetime.utcnow() + timedelta(seconds=JWT_EXP)
    to_encode = {"sub": subject, "exp": expire}
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALG)


def decode_token(token: str) -> dict:
    # Let jwt.decode raise JWTError/ExpiredSignatureError so callers can handle it explicitly
    payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    return payload
