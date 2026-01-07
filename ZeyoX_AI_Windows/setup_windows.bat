@echo off
echo.
echo [ZeyoX AI Editor] Windows Setup Utility
echo ========================================
echo.

:: Check for Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Please install Python 3.10+ and add it to PATH.
    pause
    exit /b 1
)

:: Check for Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Please install Node.js 18+.
    pause
    exit /b 1
)

:: 1. Setup Python Virtual Environment
echo [1/3] Setting up Python Virtual Environment...
cd python_engine
python -m venv env
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create virtual environment.
    pause
    exit /b 1
)

echo [2/3] Installing Python dependencies...
call env\Scripts\activate.bat
python -m pip install --upgrade pip
pip install fastapi uvicorn scenedetect[opencv] librosa numpy torch clip moviepy ffmpeg-python
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Python dependencies.
    pause
    exit /b 1
)
cd ..

:: 2. Install Node dependencies
echo [3/3] Installing Node.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install npm dependencies.
    pause
    exit /b 1
)

echo.
echo ========================================
echo [SUCCESS] Windows environment ready!
echo To start: npm run dev
echo ========================================
pause
