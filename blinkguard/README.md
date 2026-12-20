# BlinkGuard (Python + OpenCV)

Real-time blink monitoring web app powered by **Python**, **FastAPI**, **WebSockets**, and **OpenCV** (`opencv-python-headless`).

The browser captures webcam frames via `getUserMedia` and streams them over WebSocket to the Python backend, where OpenCV detects your face and eyes, estimates viewing distance, counts blinks, and returns lightweight bounding-box coordinates drawn onto a smooth live video preview.

## Run locally

From `/Users/sukalpo/Downloads/files/blinkguard`:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Then open **http://localhost:8000** in your browser and allow webcam access.

*(When you're done, press `Ctrl + C` in the terminal to stop the server.)*

## Deploy (Render / Railway)

Because this app uses a Python/OpenCV backend, deploy it as a **Docker** or **Python web service** (not a static site like Netlify/Vercel). Both platforms provide HTTPS automatically, which browsers require for webcam access.

- **Render:**
  1. Push this repo to GitHub.
  2. Create a new **Web Service** from the repo.
  3. Set **Root Directory** to `blinkguard`, **Runtime** to **Docker**, and **Health Check Path** to `/health`.
  4. (`render.yaml` is also included for Blueprint deploys.)
- **Railway:**
  1. Create a new project from the GitHub repo.
  2. Set **Root Directory** to `blinkguard` (`Dockerfile` and `Procfile` are both included).
  3. Generate a public domain (HTTPS) in service settings.

## Project structure

- `app/detector.py` — Pure OpenCV `BlinkDetector`:
  - Grayscale conversion + CLAHE contrast enhancement
  - Face detection (`haarcascade_frontalface_default.xml`)
  - Eye detection inside the upper-face ROI (`haarcascade_eye_tree_eyeglasses.xml`, fallback `haarcascade_eye.xml`)
  - Time-based blink state machine (0.06–0.85 s closed window to ignore single-frame noise and looking away)
  - Rough distance estimate using triangle similarity (`(REAL_FACE_WIDTH_CM * focal_px) / face_width_px`)
  - Rolling 60 s blink rate (first reading after 15 s) and lightweight normalized face/eye box coordinates (`overlay` toggled without re-encoding video)
- `app/main.py` — FastAPI server serving the web UI (`/`), `/health`, `/ws` WebSocket endpoint (isolated detector per client, CPU work offloaded via `asyncio.to_thread`), and camera/security headers.
- `static/` — Lightweight HTML/CSS/JS frontend for camera capture, WebSocket streaming (~7 fps), live stats, 20-20-20 break timer, eye-strain meter, and smart reminders.
- `requirements.txt`, `Dockerfile`, `render.yaml`, `Procfile` — Local and cloud deployment files.

## Privacy & No Face-Data Storage

BlinkGuard is designed to avoid storing any personal or biometric face data:

- **Zero image/video storage:** Frames are decoded strictly in memory (`cv2.imdecode`) and discarded immediately after each check. `cv2.imwrite` and disk writes are never used.
- **No facial recognition or embeddings:** OpenCV Haar cascades only detect the temporary bounding box of a face and eyes to count blinks and estimate distance—no face ID, landmarks, or biometric templates are extracted or saved.
- **No database or logging:** The server does not log frame payloads or persist session history. Only in-memory numeric counters (`totalBlinks`, `blinkRate`, `faceDistanceCm`, timestamps) exist during an active WebSocket connection and are cleared on **Reset** or when the tab closes.
- **Optional preview overlay:** When **OpenCV overlay** is enabled, the server sends back only tiny normalized `[x, y, w, h]` box coordinates (never video frames) which the browser draws over your live camera feed.

## Notes

- **Why a WebSocket bridge?** On a cloud server, `cv2.VideoCapture(0)` cannot access a visitor's webcam. Capturing frames in the browser and sending them to FastAPI over `/ws` lets the Python/OpenCV code run on any hosted Linux server.
- **Calibration:** Face distance is an uncalibrated estimate assuming a ~60° horizontal webcam FOV and ~14.5 cm average face width. Haar eye detection works best with even front lighting.
- **Tab visibility:** Keep the browser tab visible while monitoring so frames stream steadily.
