import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from utils.ffmpeg_check import check_ffmpeg
from core.orchestrator import MatchOrchestrator
from core.analyzer import VideoAnalyzer
from core.matcher import SemanticMatcher

app = FastAPI()
analyzer = VideoAnalyzer()
matcher = SemanticMatcher()

# Get local ffmpeg path
import sys
base_dir = os.path.dirname(os.path.abspath(__file__))
ffmpeg_ext = ".exe" if sys.platform == "win32" else ""
ffmpeg_bin = os.path.join(base_dir, 'bin', f'ffmpeg{ffmpeg_ext}')

orchestrator = MatchOrchestrator(
    ffmpeg_bin if os.path.exists(ffmpeg_bin) else None,
    analyzer=analyzer,
    matcher=matcher
)

# Allow interactions with Electron renderer (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "ok", "service": "ZeyoX AI Engine"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.get("/ffmpeg/version")
def get_ffmpeg_version():
    return check_ffmpeg()

@app.post("/analyze/reference")
async def analyze_reference(video_path: str):
    """Detects scenes in the reference video."""
    scenes = analyzer.detect_scenes(video_path)
    return {"scenes": scenes}

from pydantic import BaseModel

class AutomatchRequest(BaseModel):
    ref_video: str
    asset_folder: str
    output_name: str = "zeyox_output.mp4"

@app.post("/automatch")
async def trigger_automatch(request: AutomatchRequest):
    """Triggers the full AI matching and reconstruction flow."""
    ref_video = request.ref_video
    asset_folder = request.asset_folder
    import time
    timestamp = int(time.time())
    output_name = f"zeyox_replica_{timestamp}.mov"
    output_path = os.path.join(asset_folder, output_name)
    try:
        result = orchestrator.process_auto_match(ref_video, asset_folder, output_path)
        return result
    except Exception as e:
        import traceback
        import ffmpeg
        error_msg = traceback.format_exc()
        
        # Capture FFmpeg stderr if available
        if isinstance(e, ffmpeg.Error):
            stderr_out = e.stderr.decode() if e.stderr else "No stderr captured"
            print(f"❌ FFmpeg error stderr: {stderr_out}")
            error_msg += f"\nFFmpeg Stderr: {stderr_out}"
            
        print(f"❌ BACKEND_CRITICAL: {error_msg}")
        return {"status": "error", "message": str(e), "traceback": error_msg}

@app.get("/files/list")
async def list_files(folder_path: str):
    """Utility to list video files in a folder for the UI."""
    if not os.path.exists(folder_path):
        return {"error": "Path does not exist"}
    files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.mp4', '.mov', '.avi'))]
    return {"files": files}

if __name__ == "__main__":
    print("🚀 INITIALIZING ZEYOX AI ENGINE...")
    print("📍 ARCHITECTURE: FASTAPI / TORCH / CLIP")
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")
