"""Pure OpenCV blink and face-distance detector.

Uses OpenCV's built-in Haar cascades (face + eye_tree_eyeglasses),
CLAHE contrast enhancement, triangle-similarity distance estimation,
and a time-based state machine to count blinks reliably.

Returns lightweight normalized bounding-box coordinates instead of
re-encoding video frames, keeping preview smooth and zero frames echoed.
"""

from __future__ import annotations

import time
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import cv2
import numpy as np

REAL_FACE_WIDTH_CM = 14.5
MIN_BLINK_DURATION_S = 0.06
MAX_BLINK_DURATION_S = 0.85
FACE_LOST_TIMEOUT_S = 3.0
OPEN_RECENT_WINDOW_S = 1.5
ROLLING_WINDOW_S = 60.0
MIN_CALIBRATION_S = 15.0
MAX_PROCESS_WIDTH = 320


def _load_cascade(filename: str) -> cv2.CascadeClassifier:
    path = Path(cv2.data.haarcascades) / filename
    cascade = cv2.CascadeClassifier(str(path))
    if cascade.empty():
        raise RuntimeError(f"Failed to load OpenCV cascade: {path}")
    return cascade


def _load_eye_cascade() -> cv2.CascadeClassifier:
    for name in ("haarcascade_eye_tree_eyeglasses.xml", "haarcascade_eye.xml"):
        path = Path(cv2.data.haarcascades) / name
        cascade = cv2.CascadeClassifier(str(path))
        if not cascade.empty():
            return cascade
    raise RuntimeError("Failed to load an OpenCV eye cascade classifier.")


@dataclass
class BlinkDetector:
    """Tracks blink rate, total blinks, and estimated face distance for one session."""

    face_cascade: cv2.CascadeClassifier = field(
        default_factory=lambda: _load_cascade("haarcascade_frontalface_default.xml")
    )
    eye_cascade: cv2.CascadeClassifier = field(default_factory=_load_eye_cascade)
    clahe: cv2.CLAHE = field(
        default_factory=lambda: cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    )
    start_time: float = field(default_factory=time.monotonic)
    last_face_time: float = 0.0
    last_open_time: float = 0.0
    closed_since: float | None = None
    eyes_open: bool = False
    blink_timestamps: deque[float] = field(default_factory=deque)
    total_blinks: int = 0
    blink_pulse: int = 0
    face_distance_cm: int | None = None

    def reset(self) -> None:
        self.start_time = time.monotonic()
        self.last_face_time = 0.0
        self.last_open_time = 0.0
        self.closed_since = None
        self.eyes_open = False
        self.blink_timestamps.clear()
        self.total_blinks = 0
        self.blink_pulse = 0
        self.face_distance_cm = None

    def decode_frame(self, jpeg_bytes: bytes) -> np.ndarray | None:
        if not jpeg_bytes:
            return None
        buffer = np.frombuffer(jpeg_bytes, dtype=np.uint8)
        frame = cv2.imdecode(buffer, cv2.IMREAD_GRAYSCALE)
        if frame is None:
            return None
        height, width = frame.shape[:2]
        if width > MAX_PROCESS_WIDTH:
            scale = MAX_PROCESS_WIDTH / float(width)
            frame = cv2.resize(
                frame,
                (MAX_PROCESS_WIDTH, max(1, int(height * scale))),
                interpolation=cv2.INTER_AREA,
            )
        return frame

    def process_jpeg(self, jpeg_bytes: bytes, show_overlay: bool = False) -> dict[str, Any]:
        # Decode directly to grayscale (faster, lower memory, no color image kept).
        gray = self.decode_frame(jpeg_bytes)
        if gray is None:
            return self.snapshot(error="Could not decode video frame.")
        return self.process_gray(gray, show_overlay=show_overlay)

    def process_gray(self, gray: np.ndarray, show_overlay: bool = False) -> dict[str, Any]:
        """Analyze a single grayscale frame in memory and discard it immediately."""
        height, width = gray.shape[:2]
        if width > MAX_PROCESS_WIDTH:
            scale = MAX_PROCESS_WIDTH / float(width)
            gray = cv2.resize(
                gray,
                (MAX_PROCESS_WIDTH, max(1, int(height * scale))),
                interpolation=cv2.INTER_AREA,
            )

        now = time.monotonic()
        frame_h, frame_w = gray.shape[:2]
        enhanced = self.clahe.apply(gray)

        min_face = max(48, frame_w // 7)
        faces = self.face_cascade.detectMultiScale(
            enhanced,
            scaleFactor=1.2,
            minNeighbors=4,
            minSize=(min_face, min_face),
        )

        eye_state = "no-face"
        boxes: dict[str, Any] | None = None

        if len(faces) > 0:
            # Track the largest face in view.
            x, y, w, h = max(faces, key=lambda rect: rect[2] * rect[3])
            self.last_face_time = now

            # Triangle-similarity rough estimate assuming ~60 deg horizontal webcam FOV.
            focal_px = frame_w * 0.9
            self.face_distance_cm = round((REAL_FACE_WIDTH_CM * focal_px) / max(w, 1))

            # Search only the upper half of the face ROI for eyes.
            roi_top = y + int(0.14 * h)
            roi_bottom = min(frame_h, y + int(0.58 * h))
            roi_gray = enhanced[roi_top:roi_bottom, x : x + w]

            min_eye = max(12, w // 9)
            eyes = self.eye_cascade.detectMultiScale(
                roi_gray,
                scaleFactor=1.12,
                minNeighbors=4,
                minSize=(min_eye, min_eye),
                maxSize=(int(w * 0.45), int(h * 0.35)),
            )

            detected_open = len(eyes) >= 1
            if detected_open:
                eye_state = "open"
                if self.closed_since is not None:
                    closed_duration = now - self.closed_since
                    if MIN_BLINK_DURATION_S <= closed_duration <= MAX_BLINK_DURATION_S:
                        self.blink_timestamps.append(now)
                        self.total_blinks += 1
                        self.blink_pulse += 1
                    self.closed_since = None
                self.eyes_open = True
                self.last_open_time = now
            else:
                eye_state = "closed"
                if self.closed_since is None and (now - self.last_open_time) <= OPEN_RECENT_WINDOW_S:
                    self.closed_since = now
                elif (
                    self.closed_since is not None
                    and (now - self.closed_since) > MAX_BLINK_DURATION_S
                ):
                    self.closed_since = None
                self.eyes_open = False

            if show_overlay:
                boxes = {
                    "face": [
                        round(x / frame_w, 4),
                        round(y / frame_h, 4),
                        round(w / frame_w, 4),
                        round(h / frame_h, 4),
                    ],
                    "eyes": [
                        [
                            round((x + ex) / frame_w, 4),
                            round((roi_top + ey) / frame_h, 4),
                            round(ew / frame_w, 4),
                            round(eh / frame_h, 4),
                        ]
                        for ex, ey, ew, eh in eyes
                    ],
                }
        else:
            self.closed_since = None
            self.eyes_open = False

        snap = self.snapshot(now=now, eye_state=eye_state)
        if show_overlay:
            snap["boxes"] = boxes
        return snap

    def snapshot(
        self,
        now: float | None = None,
        eye_state: str = "no-face",
        error: str = "",
    ) -> dict[str, Any]:
        ts = time.monotonic() if now is None else now
        elapsed_s = max(0.0, ts - self.start_time)

        while self.blink_timestamps and (ts - self.blink_timestamps[0]) > ROLLING_WINDOW_S:
            self.blink_timestamps.popleft()

        face_detected = self.last_face_time > 0 and (ts - self.last_face_time) < FACE_LOST_TIMEOUT_S

        blink_rate: int | None = None
        if face_detected and elapsed_s >= MIN_CALIBRATION_S:
            window = min(elapsed_s, ROLLING_WINDOW_S)
            blink_rate = round((len(self.blink_timestamps) * 60.0) / window)

        strain: str | None = None
        if blink_rate is not None:
            level = 0 if blink_rate >= 15 else 1 if blink_rate >= 10 else 2
            if elapsed_s > 5400:
                level = min(2, level + 1)
            strain = ["Comfortable", "Moderate", "High"][level]

        return {
            "faceDetected": face_detected,
            "eyeState": eye_state,
            "blinkRate": blink_rate,
            "sessionSeconds": int(elapsed_s),
            "faceDistanceCm": self.face_distance_cm if face_detected else None,
            "totalBlinks": self.total_blinks,
            "blinkPulse": self.blink_pulse,
            "strain": strain,
            "error": error,
        }
