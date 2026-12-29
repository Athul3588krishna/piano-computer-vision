# Air Piano AI 🎹✋

A complete client-side **AI-powered Virtual Air Piano** built with **React**, **Vite**, **MediaPipe Hand Landmarker**, and **Tone.js**. Play a responsive 2-octave (24-key) virtual piano in mid-air using your laptop webcam — no backend server or Python required.

---

## Screenshots

### Main Studio View
Live webcam stage, 2-octave virtual piano (`C4`–`B5`), live telemetry panel, and instrument controls.

![Air Piano AI Studio Home](docs/screenshots/studio-home.png)

### Learning Mode
Step-by-step guided practice exercises with glowing purple target keys directly on the virtual piano.

![Air Piano AI Learning Mode](docs/screenshots/learning-mode.png)

### Recording Studio
Capture timestamped note sequences, play them back instantly, and save takes persistently in `localStorage`.

![Air Piano AI Recording Studio](docs/screenshots/recording-studio.png)

### How to Play Guide
Built-in onboarding instructions explaining hand placement, press-and-release gestures, and keyboard shortcuts.

![Air Piano AI How to Play Guide](docs/screenshots/how-to-play.png)

---

## Features

- **Real-Time Hand Tracking (MediaPipe Tasks Vision)**
  - Tracks up to **2 hands** (Left & Right color-coded) and all **21 landmarks** per hand.
  - GPU WebGL delegate with automatic CPU fallback.
  - High-performance **HTML5 Canvas** skeleton & strike-zone overlay.
- **Intelligent Press-and-Release Gesture Engine**
  - Uses a per-finger state machine: `IDLE → HOVERING → PRESSED → RELEASED`.
  - Hybrid detection combining **downward fingertip velocity**, **palm-normalized vertical dip**, and **PIP joint flexion angle**.
  - Includes exponential smoothing, confirmation frames (debouncing), cooldown timing, and duplicate-note prevention.
  - Supports single-finger (index) or **Multi-Finger Mode** (index, middle, ring, and little fingers).
- **Real-Time Polyphonic Audio (Tone.js)**
  - Master limiter (`Tone.Limiter`) and subtle studio reverb to prevent clipping.
  - 4 selectable instrument presets: *Acoustic Grand*, *Electric Piano*, *Warm Studio Pad*, and *Bright Keys*.
  - Volume slider, mute toggle, and built-in **Metronome** (60–180 BPM).
- **2-Octave Virtual Piano (C4 – B5)**
  - 14 white keys & 10 black keys with tactile press animations, hover previews, scale highlights, and keyboard shortcuts (`Z–J` white, `1–U` black).
- **Learning Mode & Recording Studio**
  - Interactive guided exercises (*C Major Scale*, *Twinkle Twinkle*, *Ode to Joy*, *C & G Triads*) with step-by-step glowing key targets.
  - Record, playback, clear, and save takes persistently in `localStorage`.
- **Calibration & Error Handling**
  - Clear, user-friendly handling for denied/missing webcam, stream interruption, MediaPipe model load failure, and audio autoplay unlocking.
  - Adjustable sensitivity, repeat cooldown, camera mirroring, fullscreen studio mode, and skeleton visibility.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, JavaScript (ES6+), Vite, CSS3, HTML5 |
| Computer Vision | `@mediapipe/tasks-vision` (Hand Landmarker) |
| Camera | Browser MediaDevices API (`getUserMedia`) |
| Audio | `tone` (Tone.js `PolySynth`, `Limiter`, `Reverb`) |
| Visualization | HTML5 Canvas, CSS Animations, `lucide-react` |

---

## Project Structure

```text
air-piano-ai/
├── docs/
│   └── screenshots/
│       ├── studio-home.png
│       ├── learning-mode.png
│       ├── recording-studio.png
│       └── how-to-play.png
├── public/
│   └── models/
├── src/
│   ├── components/
│   │   ├── Camera.jsx
│   │   ├── ControlPanel.jsx
│   │   ├── HandTracker.jsx
│   │   ├── LearningMode.jsx
│   │   ├── Navbar.jsx
│   │   ├── Piano.jsx
│   │   ├── PianoKey.jsx
│   │   ├── RecordingPanel.jsx
│   │   └── StatusPanel.jsx
│   ├── hooks/
│   │   ├── useCamera.js
│   │   ├── useHandTracking.js
│   │   └── usePianoAudio.js
│   ├── utils/
│   │   ├── gestureDetection.js
│   │   ├── handGeometry.js
│   │   └── pianoMapping.js
│   ├── styles/
│   │   ├── dashboard.css
│   │   ├── global.css
│   │   └── piano.css
│   ├── App.css
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Installation & Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview the production build
npm run preview
```

Open the local URL shown in your terminal (typically `http://localhost:5173`), click **Start Camera**, allow webcam access, align your hands in the glowing strike zone, and tap downward to play!

---

## Keyboard Shortcuts

| Key Group | Computer Keys | Piano Notes |
| --- | --- | --- |
| White Keys (Octave 4) | `Z` `X` `C` `V` `B` `N` `M` | `C4` – `B4` |
| White Keys (Octave 5) | `A` `S` `D` `F` `G` `H` `J` | `C5` – `B5` |
| Black Keys (Octave 4) | `1` `2` `3` `4` `5` | `C#4` `D#4` `F#4` `G#4` `A#4` |
| Black Keys (Octave 5) | `W` `E` `T` `Y` `U` | `C#5` `D#5` `F#5` `G#5` `A#5` |

---

## Browser Compatibility & Requirements

- Modern desktop or mobile browser with WebRTC (`getUserMedia`), WebGL, and Web Audio API support (Chrome, Edge, Firefox, Safari).
- Webcam access requires either `localhost` or `https://`.
- Internet access is needed on first load to fetch the official MediaPipe `hand_landmarker.task` model from CDN (or place a local copy in `public/models/`).
