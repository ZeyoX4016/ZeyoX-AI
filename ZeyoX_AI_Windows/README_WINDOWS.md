# ZeyoX AI Editor - Windows Developer Package

This folder contains a Windows-compatible version of the ZeyoX AI Editor.

## 🚀 Quick Setup

1.  **Extract** this folder to your machine.
2.  **Run** `setup_windows.bat`. This will:
    *   Initialize a Python Virtual Environment (`python_engine/env`).
    *   Install all AI dependencies (Torch, CLIP, FastAPI, etc.).
    *   Install Node.js dependencies for Electron.
3.  **FFmpeg**: Ensure you place a Windows FFmpeg binary (`ffmpeg.exe`) inside `python_engine/bin/`.

## ⚙️ How to Run

After setup is complete, run:
```bash
npm run dev
```

## 🛠 Key Changes for Windows
*   **Electron Spawning**: The backend launch logic is now cross-platform and looks for `env/Scripts/python.exe` on Windows.
*   **FFmpeg Binary**: The engine now looks for `ffmpeg.exe` if running on a Windows host.
*   **Path Resolution**: All core paths use platform-agnostic joining.

## 📦 Dependencies
*   Python 3.10+
*   Node.js 18+
*   FFmpeg Windows Binary (essential for video processing)
