import os
import sys

# Add python_engine to path
sys.path.append('/Users/zeyox/Desktop/ZeyoX Editor/python_engine')

from core.analyzer import VideoAnalyzer

analyzer = VideoAnalyzer()
ref_video = "/Users/zeyox/Desktop/maybach music.mp4"

print("--- DIAGNOSTICS ---")
info = analyzer.get_video_info(ref_video)
print(f"Video Info: {info}")

beats_data = analyzer.detect_beats(ref_video)
print(f"Beats Count: {len(beats_data['beats'])}")
if beats_data['beats']:
    print(f"First Beat: {beats_data['beats'][0]}")
    print(f"Last Beat: {beats_data['beats'][-1]}")

scenes = analyzer.detect_scenes(ref_video)
print(f"Scenes Count: {len(scenes)}")
for i, s in enumerate(scenes):
    print(f"Scene {i}: Start={s['start']}, Duration={s['duration']}")
