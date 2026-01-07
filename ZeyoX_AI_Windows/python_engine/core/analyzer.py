import os
import cv2
from scenedetect import detect, ContentDetector
import librosa
import numpy as np
import gc

class VideoAnalyzer:
    @staticmethod
    def detect_scenes(video_path):
        """
        Detects cut points in a video using content detection.
        Returns a list of timestamps (seconds).
        """
        print(f"Analyzing scenes for: {video_path}")
        scene_list = detect(video_path, ContentDetector())
        
        # Convert scene endpoints to seconds
        cuts = []
        for i, scene in enumerate(scene_list):
            cuts.append({
                "start": scene[0].get_seconds(),
                "end": scene[1].get_seconds(),
                "duration": scene[1].get_seconds() - scene[0].get_seconds()
            })
        
        # Cleanup
        gc.collect()
        return cuts

    @staticmethod
    def detect_beats(audio_path):
        """
        Detects audio transients (beats) using librosa.
        Force lower sample rate (22050) to save massive RAM on long files.
        """
        # sr=22050 is the industry standard for lightweight analysis
        y, sr = librosa.load(audio_path, sr=22050)
        tempo, beats = librosa.beat.beat_track(y=y, sr=sr)
        beat_times = librosa.frames_to_time(beats, sr=sr)
        
        # Explicitly delete the heavy waveform array from RAM
        del y
        gc.collect()
        
        return {
            "tempo": float(tempo),
            "beats": beat_times.tolist()
        }

    @staticmethod
    def get_video_info(video_path):
        """
        Extracts basic metadata using OpenCV.
        """
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return None
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        cap.release()
        
        return {
            "fps": fps,
            "duration": duration,
            "resolution": f"{width}x{height}",
            "frames": frame_count
        }
