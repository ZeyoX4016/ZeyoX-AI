import py7zr
import os

archive_path = 'python_engine/bin/ffmpeg.zip'
extract_path = 'python_engine/bin'

print(f"Extracting {archive_path} to {extract_path}...")

with py7zr.SevenZipFile(archive_path, mode='r') as z:
    z.extractall(path=extract_path)

print("Extraction complete.")
print("Files in bin:", os.listdir(extract_path))
