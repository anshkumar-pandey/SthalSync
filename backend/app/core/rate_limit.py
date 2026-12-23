"""Lightweight zero-cost in-memory rate limiter (no external Redis dependency)."""

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Request

from app.core.config import get_settings
from app.core.errors import AppError


class InMemoryRateLimiter:
    """Fixed/sliding window per-client IP rate limiter suitable for single-instance MVP."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise AppError(
                    status_code=429,
                    code="RATE_LIMIT_EXCEEDED",
                    message="Too many requests. Please slow down and try again shortly.",
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


_global_limiter: InMemoryRateLimiter | None = None
_otp_limiter: InMemoryRateLimiter | None = None


def get_rate_limiter() -> InMemoryRateLimiter:
    global _global_limiter
    if _global_limiter is None:
        settings = get_settings()
        _global_limiter = InMemoryRateLimiter(
            max_requests=settings.rate_limit_requests_per_minute,
            window_seconds=60,
        )
    return _global_limiter


def get_otp_rate_limiter() -> InMemoryRateLimiter:
    """Strict OTP preparation throttle (max 5 OTP starts per 10 minutes per client)."""
    global _otp_limiter
    if _otp_limiter is None:
        _otp_limiter = InMemoryRateLimiter(max_requests=5, window_seconds=600)
    return _otp_limiter


async def enforce_rate_limit(request: Request) -> None:
    """FastAPI dependency that throttles sensitive or write endpoints by client IP."""
    client_host = request.client.host if request.client else "unknown"
    key = f"{client_host}:{request.url.path}"
    get_rate_limiter().check(key)


async def enforce_otp_rate_limit(request: Request) -> None:
    """Strict FastAPI dependency that prevents OTP request flooding per client IP."""
    client_host = request.client.host if request.client else "unknown"
    key = f"otp:{client_host}:{request.url.path}"
    get_otp_rate_limiter().check(key)
