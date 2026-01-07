import os
import shutil
import subprocess

def check_ffmpeg():
    # PATHS
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    local_ffmpeg = os.path.join(base_dir, 'bin', 'ffmpeg')

    if os.path.exists(local_ffmpeg):
        ffmpeg_path = local_ffmpeg
    else:
        ffmpeg_path = shutil.which('ffmpeg')
    
    if not ffmpeg_path:
        return {
            "available": False, 
            "error": "FFmpeg not found in python_engine/bin or system PATH."
        }

    try:
        result = subprocess.run([ffmpeg_path, '-version'], capture_output=True, text=True)
        version = result.stdout.split('\n')[0]
        return {
            "available": True,
            "version": version,
            "path": ffmpeg_path
        }
    except Exception as e:
        return {
            "available": False,
            "error": str(e)
        }
