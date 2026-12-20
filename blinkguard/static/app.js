(() => {
  const RING_CIRC = 2 * Math.PI * 88;
  const BREAK_CIRC = 2 * Math.PI * 52;
  const SEND_INTERVAL_MS = 100;
  const CAPTURE_WIDTH = 320;
  const CAPTURE_QUALITY = 0.6;
  const THEME_KEY = "blinkguard:theme";

  const $ = (id) => document.getElementById(id);

  const els = {
    greeting: $("greeting"),
    statusPill: $("status-pill"),
    overlayToggle: $("overlay-toggle"),
    notifToggle: $("notif-toggle"),
    testNotifBtn: $("test-notif-btn"),
    themeToggle: $("theme-toggle"),
    ringWrap: $("ring-wrap"),
    ringProgress: $("ring-progress"),
    blinkRate: $("blink-rate"),
    statusTitle: $("status-title"),
    statusDesc: $("status-desc"),
    eyeStateBadge: $("eye-state-badge"),
    offPanel: $("off-panel"),
    offMessage: $("off-message"),
    onPanel: $("on-panel"),
    onFooter: $("on-footer"),
    toggleBtn: $("toggle-btn"),
    stopBtn: $("stop-btn"),
    resetBtn: $("reset-btn"),
    localVideo: $("local-video"),
    overlayCanvas: $("overlay-canvas"),
    facePill: $("face-pill"),
    mRate: $("m-rate"),
    mSession: $("m-session"),
    mDist: $("m-dist"),
    mFps: $("m-fps"),
    sTime: $("s-time"),
    sTotal: $("s-total"),
    sAvg: $("s-avg"),
    sBreaks: $("s-breaks"),
    sDist: $("s-dist"),
    strainLabel: $("strain-label"),
    strainTrack: $("strain-track"),
    strainDot: $("strain-dot"),
    reminderCard: $("reminder-card"),
    reminderText: $("reminder-text"),
    snoozeBtn: $("snooze-btn"),
    takeBreakBtn: $("take-break-btn"),
    breakProgress: $("break-progress"),
    breakLeft: $("break-left"),
    breakDesc: $("break-desc"),
    breakBtn: $("break-btn"),
    toasts: $("toasts"),
    canvas: $("capture-canvas"),
  };

  const captureCtx = els.canvas.getContext("2d");
  const overlayCtx = els.overlayCanvas.getContext("2d");

  const state = {
    running: false,
    stream: null,
    ws: null,
    worker: null,
    fallbackTimerId: null,
    waitingReply: false,
    sessionStartMs: 0,
    lastPulse: 0,
    lastSessionSec: 0,
    snoozeUntilSec: 0,
    breaks: 0,
    lastNotice: {},
    processedTimestamps: [],
    breakLeft: 20,
    breakTimerId: null,
  };

  function getThemeColor(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // storage blocked
    }
  }

  function setGreeting() {
    const h = new Date().getHours();
    let text = "BlinkGuard";
    if (h >= 5 && h < 12) text = "Good morning";
    else if (h >= 12 && h < 17) text = "Good afternoon";
    else if (h >= 17 && h < 22) text = "Good evening";
    else text = "Working late";
    els.greeting.textContent = text;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    const h = Math.floor(m / 60);
    const mm = String(m % 60).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  async function ensureNotificationPermission() {
    if (!("Notification" in window)) return "unsupported";
    if (Notification.permission === "default") {
      try {
        return await Notification.requestPermission();
      } catch {
        return Notification.permission;
      }
    }
    return Notification.permission;
  }

  function sendDesktopNotification(title, body, force = false) {
    if (!("Notification" in window)) return false;
    if (Notification.permission !== "granted") return false;
    if (!force && !document.hidden) return false;
    try {
      const n = new Notification(title, { body, tag: `blinkguard-${title}` });
      setTimeout(() => n.close(), 6000);
      return true;
    } catch {
      return false;
    }
  }

  function showToast(title, body, desktop = true) {
    const node = document.createElement("div");
    node.className = "toast";
    node.innerHTML = "<strong></strong><span></span>";
    node.querySelector("strong").textContent = title;
    node.querySelector("span").textContent = body;
    els.toasts.appendChild(node);
    setTimeout(() => node.remove(), 4500);

    if (desktop && els.notifToggle.checked) {
      sendDesktopNotification(title, body);
    }
  }

  function maybeNotify(key, gapSec, title, body) {
    if (!els.notifToggle.checked) return;
    const now = Date.now();
    if (now - (state.lastNotice[key] || 0) < gapSec * 1000) return;
    state.lastNotice[key] = now;
    showToast(title, body);
  }

  function clearOverlay() {
    if (els.overlayCanvas.width && els.overlayCanvas.height) {
      overlayCtx.clearRect(0, 0, els.overlayCanvas.width, els.overlayCanvas.height);
    }
  }

  function drawOverlay(boxes, eyeState) {
    const rect = els.localVideo.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (els.overlayCanvas.width !== w || els.overlayCanvas.height !== h) {
      els.overlayCanvas.width = w;
      els.overlayCanvas.height = h;
    }
    overlayCtx.clearRect(0, 0, w, h);
    if (!els.overlayToggle.checked || !boxes || !boxes.face) return;

    const accent = getThemeColor("--accent") || "#10b981";
    const alert = getThemeColor("--alert") || "#ef4444";

    const [fx, fy, fw, fh] = boxes.face;
    overlayCtx.lineWidth = 1.75;
    overlayCtx.strokeStyle = eyeState === "closed" ? alert : "rgba(255, 255, 255, 0.85)";
    overlayCtx.strokeRect(fx * w, fy * h, fw * w, fh * h);

    overlayCtx.strokeStyle = accent;
    for (const [ex, ey, ew, eh] of boxes.eyes || []) {
      overlayCtx.strokeRect(ex * w, ey * h, ew * w, eh * h);
    }
  }

  function startBackgroundTicker() {
    stopBackgroundTicker();
    const onTick = () => {
      if (!state.running) return;
      sendFrame();
      const elapsedSec = Math.floor((Date.now() - state.sessionStartMs) / 1000);
      if (elapsedSec >= 1800) {
        maybeNotify("break", 1800, "Break reminder", "Time for a quick 20-20-20 break.");
      }
      if (elapsedSec >= 5400) {
        maybeNotify("long", 1800, "Long session", "You've been at the screen for over 90 minutes.");
      }
    };

    try {
      const code = `const id = setInterval(() => postMessage(0), ${SEND_INTERVAL_MS}); onmessage = () => clearInterval(id);`;
      const blob = new Blob([code], { type: "application/javascript" });
      const worker = new Worker(URL.createObjectURL(blob));
      worker.onmessage = onTick;
      state.worker = worker;
    } catch {
      state.fallbackTimerId = setInterval(onTick, SEND_INTERVAL_MS);
    }
  }

  function stopBackgroundTicker() {
    if (state.worker) {
      state.worker.postMessage("stop");
      state.worker.terminate();
      state.worker = null;
    }
    if (state.fallbackTimerId) {
      clearInterval(state.fallbackTimerId);
      state.fallbackTimerId = null;
    }
  }

  function setModeUI(mode, message) {
    els.statusPill.className = `status-pill ${mode}`;
    els.statusPill.textContent = mode === "on" ? "Active" : mode === "loading" ? "Starting" : "Off";

    if (mode === "on") {
      els.offPanel.classList.add("hidden");
      els.onPanel.classList.remove("hidden");
      els.onFooter.classList.remove("hidden");
      els.resetBtn.classList.remove("hidden");
      els.stopBtn.classList.remove("hidden");
    } else {
      els.offPanel.classList.remove("hidden");
      els.onPanel.classList.add("hidden");
      els.onFooter.classList.add("hidden");
      els.resetBtn.classList.add("hidden");
      els.stopBtn.classList.add("hidden");
      els.toggleBtn.disabled = mode === "loading";
      els.toggleBtn.textContent = mode === "loading" ? "Starting…" : "Start monitoring";
      els.eyeStateBadge.className = "tag";
      els.eyeStateBadge.textContent = mode === "loading" ? "Connecting" : "Idle";
      if (message) els.offMessage.textContent = message;
      els.reminderCard.classList.add("hidden");
      clearOverlay();
    }
  }

  function updateUI(snap) {
    const now = Date.now();
    state.processedTimestamps.push(now);
    state.processedTimestamps = state.processedTimestamps.filter((t) => now - t < 2000);
    const fps = (state.processedTimestamps.length / 2).toFixed(1);

    state.lastSessionSec = snap.sessionSeconds;
    const b = snap.blinkRate;
    const distText = snap.faceDistanceCm === null ? "—" : `${snap.faceDistanceCm} cm`;
    const avg =
      snap.sessionSeconds >= 15
        ? `${Math.round(snap.totalBlinks / (snap.sessionSeconds / 60))} /min`
        : "—";

    els.blinkRate.textContent = b === null ? "—" : String(b);
    els.mRate.textContent = b === null ? "—" : `${b} /min`;
    els.mSession.textContent = formatTime(snap.sessionSeconds);
    els.mDist.textContent = distText;
    els.mFps.textContent = `${fps} fps`;

    els.sTime.textContent = formatTime(snap.sessionSeconds);
    els.sTotal.textContent = String(snap.totalBlinks);
    els.sAvg.textContent = avg;
    els.sDist.textContent = distText;

    const pct = b === null ? 0 : Math.min(1, b / 20);
    els.ringProgress.style.strokeDashoffset = String(RING_CIRC * (1 - pct));
    els.ringProgress.style.stroke =
      b === null
        ? getThemeColor("--accent")
        : b >= 15
        ? getThemeColor("--accent")
        : b >= 10
        ? getThemeColor("--warn")
        : getThemeColor("--alert");

    if (snap.blinkPulse > state.lastPulse) {
      state.lastPulse = snap.blinkPulse;
      els.ringWrap.classList.remove("pulse");
      void els.ringWrap.offsetWidth;
      els.ringWrap.classList.add("pulse");
    }

    els.facePill.textContent = snap.faceDetected ? "Face detected" : "No face";
    els.eyeStateBadge.className = `tag ${snap.eyeState === "open" ? "open" : snap.eyeState === "closed" ? "closed" : ""}`;
    els.eyeStateBadge.textContent =
      snap.eyeState === "open"
        ? "Eyes open"
        : snap.eyeState === "closed"
        ? "Eyes closed"
        : "No face";

    if ("boxes" in snap) {
      drawOverlay(snap.boxes, snap.eyeState);
    }

    if (!snap.faceDetected) {
      els.statusTitle.textContent = "No face in view";
      els.statusDesc.textContent = "Face the camera with even lighting.";
    } else if (b === null) {
      els.statusTitle.textContent = "Calibrating";
      els.statusDesc.textContent = "First reading appears after 15 seconds.";
    } else if (b >= 15) {
      els.statusTitle.textContent = "Comfortable pace";
      els.statusDesc.textContent = "Your blink rate looks healthy.";
    } else if (b >= 10) {
      els.statusTitle.textContent = "Slightly low";
      els.statusDesc.textContent = "Try taking a few slow blinks.";
    } else {
      els.statusTitle.textContent = "Rest your eyes";
      els.statusDesc.textContent = "Blink rate is below 10 per minute.";
    }

    if (snap.strain) {
      const pos = snap.strain === "Comfortable" ? 16 : snap.strain === "Moderate" ? 50 : 84;
      const color =
        snap.strain === "Comfortable"
          ? getThemeColor("--accent")
          : snap.strain === "Moderate"
          ? getThemeColor("--warn")
          : getThemeColor("--alert");
      els.strainTrack.classList.remove("inactive");
      els.strainDot.style.left = `${pos}%`;
      els.strainLabel.textContent = snap.strain;
      els.strainLabel.style.color = color;
    } else {
      els.strainTrack.classList.add("inactive");
      els.strainLabel.textContent = "Waiting";
      els.strainLabel.style.color = "";
    }

    const lowBlink =
      snap.faceDetected && b !== null && b < 10 && snap.sessionSeconds > state.snoozeUntilSec;
    els.reminderCard.classList.toggle("hidden", !lowBlink);
    if (lowBlink) {
      els.reminderText.textContent = "Your blink rate dropped below 10/min. Take a moment to rest.";
      maybeNotify("blink", 60, "Blink reminder", "Try a few slow, full blinks.");
    }
    if (snap.faceDetected && snap.faceDistanceCm !== null && snap.faceDistanceCm < 40) {
      maybeNotify("close", 300, "Too close to screen", "Sit back a little further.");
    }
  }

  function sendFrame() {
    if (!state.running || !state.ws || state.ws.readyState !== WebSocket.OPEN) return;
    if (state.waitingReply) return;
    const video = els.localVideo;
    if (video.readyState < 2 || !video.videoWidth) return;

    const targetW = Math.min(CAPTURE_WIDTH, video.videoWidth);
    const targetH = Math.max(1, Math.round((video.videoHeight / video.videoWidth) * targetW));
    els.canvas.width = targetW;
    els.canvas.height = targetH;
    captureCtx.drawImage(video, 0, 0, targetW, targetH);

    state.waitingReply = true;
    els.canvas.toBlob(
      (blob) => {
        if (!blob || !state.ws || state.ws.readyState !== WebSocket.OPEN) {
          state.waitingReply = false;
          return;
        }
        state.ws.send(blob);
      },
      "image/jpeg",
      CAPTURE_QUALITY
    );
  }

  async function start() {
    if (state.running) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setModeUI("off", "Camera access needs a modern browser on localhost or HTTPS.");
      return;
    }

    setModeUI("loading");

    if (els.notifToggle.checked) {
      ensureNotificationPermission().then((perm) => {
        if (perm === "denied") {
          showToast(
            "Alerts blocked",
            "Allow Notifications in browser and system settings.",
            false
          );
        }
      });
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
    } catch (err) {
      const name = err?.name || "";
      setModeUI(
        "off",
        name === "NotAllowedError" || name === "SecurityError"
          ? "Camera access was blocked. Allow camera permission in the address bar and try again."
          : name === "NotFoundError"
          ? "No webcam was found on this device."
          : "Could not open the camera."
      );
      return;
    }

    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.binaryType = "arraybuffer";

    ws.onopen = async () => {
      state.running = true;
      state.stream = stream;
      state.ws = ws;
      state.waitingReply = false;
      state.sessionStartMs = Date.now();
      state.lastPulse = 0;
      state.lastSessionSec = 0;
      state.snoozeUntilSec = 0;
      state.processedTimestamps = [];

      els.localVideo.srcObject = stream;
      await els.localVideo.play();
      ws.send(JSON.stringify({ type: "overlay", enabled: els.overlayToggle.checked }));
      setModeUI("on");
      startBackgroundTicker();
    };

    ws.onmessage = (event) => {
      state.waitingReply = false;
      try {
        const snap = JSON.parse(event.data);
        if (snap.error) {
          showToast("Frame error", snap.error, false);
          return;
        }
        updateUI(snap);
      } catch {
        // ignore malformed message
      }
    };

    ws.onerror = () => stop("Could not connect to the monitoring server.");
    ws.onclose = () => {
      if (state.running) stop("Connection to the server closed.");
    };

    stream.getVideoTracks()[0].addEventListener("ended", () => stop("Camera disconnected."));
  }

  function stop(message) {
    state.running = false;
    state.waitingReply = false;
    stopBackgroundTicker();
    if (state.ws) {
      const ws = state.ws;
      state.ws = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    els.localVideo.srcObject = null;
    clearOverlay();
    setModeUI(
      "off",
      message || "Frames are analyzed in memory to count blinks and never saved or logged."
    );
  }

  function updateBreakUI() {
    const pct = (20 - state.breakLeft) / 20;
    els.breakProgress.style.strokeDashoffset = String(BREAK_CIRC * (1 - pct));
    els.breakLeft.innerHTML = `${state.breakLeft}<small>s</small>`;
  }

  function toggleBreakTimer() {
    if (state.breakTimerId) {
      clearInterval(state.breakTimerId);
      state.breakTimerId = null;
      els.breakBtn.textContent = state.breakLeft < 20 ? "Resume" : "Start timer";
      return;
    }
    els.breakDesc.textContent = "Look at something 20 ft (6 m) away for 20 seconds.";
    els.breakBtn.textContent = "Pause";
    state.breakTimerId = setInterval(() => {
      state.breakLeft -= 1;
      if (state.breakLeft <= 0) {
        clearInterval(state.breakTimerId);
        state.breakTimerId = null;
        state.breakLeft = 20;
        state.breaks += 1;
        els.sBreaks.textContent = String(state.breaks);
        els.breakDesc.textContent = "Break complete. Eyes rested.";
        els.breakBtn.textContent = "Start timer";
        showToast("Break complete", "Nice — your eyes had a quick rest.");
      }
      updateBreakUI();
    }, 1000);
  }

  els.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });
  els.toggleBtn.addEventListener("click", start);
  els.stopBtn.addEventListener("click", () => stop());
  els.resetBtn.addEventListener("click", () => {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.sessionStartMs = Date.now();
      state.lastPulse = 0;
      state.lastSessionSec = 0;
      state.snoozeUntilSec = 0;
      state.ws.send(JSON.stringify({ type: "reset" }));
      showToast("Session reset", "Counters restarted.", false);
    }
  });
  els.overlayToggle.addEventListener("change", () => {
    if (!els.overlayToggle.checked) clearOverlay();
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify({ type: "overlay", enabled: els.overlayToggle.checked }));
    }
  });
  els.notifToggle.addEventListener("change", async () => {
    if (els.notifToggle.checked) {
      const perm = await ensureNotificationPermission();
      if (perm === "denied") {
        showToast(
          "Alerts blocked",
          "Allow Notifications in browser and system settings.",
          false
        );
      }
    }
  });
  els.testNotifBtn.addEventListener("click", async () => {
    const perm = await ensureNotificationPermission();
    if (perm === "granted") {
      sendDesktopNotification("BlinkGuard", "Alerts are working.", true);
      showToast("Test sent", "Check for the system notification banner.", false);
    } else if (perm === "denied") {
      showToast(
        "Alerts blocked",
        "Allow Notifications in your browser address bar and macOS System Settings.",
        false
      );
    } else {
      showToast("Not supported", "This browser does not support desktop alerts.", false);
    }
  });
  els.snoozeBtn.addEventListener("click", () => {
    state.snoozeUntilSec = state.lastSessionSec + 120;
    els.reminderCard.classList.add("hidden");
  });
  els.takeBreakBtn.addEventListener("click", () => {
    els.reminderCard.classList.add("hidden");
    if (!state.breakTimerId) toggleBreakTimer();
  });
  els.breakBtn.addEventListener("click", toggleBreakTimer);

  // Keep greeting accurate if left open across time boundaries.
  setGreeting();
  setInterval(setGreeting, 60000);
  updateBreakUI();
})();
