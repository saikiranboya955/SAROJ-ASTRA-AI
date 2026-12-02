from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

# Use argon2 for better security and no 72-byte limit
ph = PasswordHasher(
    time_cost=2,  # Lower time cost for faster testing
    memory_cost=512,  # Lower memory cost for faster testing
    parallelism=2
)


def hash_password(password: str) -> str:
    return ph.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        ph.verify(hashed_password, plain_password)
        return True
    except VerifyMismatchError:
        return False
