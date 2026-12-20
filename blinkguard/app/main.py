"""FastAPI server for BlinkGuard (Python + OpenCV edition)."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.detector import BlinkDetector

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="BlinkGuard", version="1.0.0")


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers["Permissions-Policy"] = "camera=(self)"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response


app.add_middleware(SecurityHeadersMiddleware)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.websocket("/ws")
async def monitor_socket(websocket: WebSocket) -> None:
    """Receives JPEG frames (binary) or control messages (JSON text) and returns metrics."""
    await websocket.accept()
    detector = BlinkDetector()
    show_overlay = True

    try:
        while True:
            message = await websocket.receive()
            if message.get("type") == "websocket.disconnect":
                break

            if "text" in message and message["text"]:
                try:
                    payload = json.loads(message["text"])
                except json.JSONDecodeError:
                    continue
                if payload.get("type") == "reset":
                    detector.reset()
                    await websocket.send_json(detector.snapshot())
                elif payload.get("type") == "overlay":
                    show_overlay = bool(payload.get("enabled", True))
                continue

            frame_bytes = message.get("bytes")
            if frame_bytes:
                snapshot = await asyncio.to_thread(
                    detector.process_jpeg, frame_bytes, show_overlay
                )
                await websocket.send_json(snapshot)
    except WebSocketDisconnect:
        pass
