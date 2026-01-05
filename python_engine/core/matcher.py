import torch
import clip
from PIL import Image
import cv2
import numpy as np
import os

class SemanticMatcher:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        # Using the base model for speed/local processing
        self.model, self.preprocess = clip.load("ViT-B/32", device=self.device)
        print(f"Loaded CLIP model on {self.device}")

    def extract_features(self, image_path_or_nparray):
        """
        Extracts CLIP embeddings from an image.
        """
        if isinstance(image_path_or_nparray, str):
            image = self.preprocess(Image.open(image_path_or_nparray)).unsqueeze(0).to(self.device)
        else:
            # Assume it's an OpenCV BGR frame
            image_rgb = cv2.cvtColor(image_path_or_nparray, cv2.COLOR_BGR2RGB)
            image = self.preprocess(Image.fromarray(image_rgb)).unsqueeze(0).to(self.device)

        with torch.no_grad():
            image_features = self.model.encode_image(image)
        
        return image_features / image_features.norm(dim=-1, keepdim=True)

    def match_scenes(self, ref_feature, asset_features_list):
        """
        Finds the best match between a reference feature and a list of asset features.
        Returns index and similarity score.
        """
        # asset_features_list should be a stacked tensor
        similarities = (ref_feature @ asset_features_list.T).squeeze(0)
        best_match_idx = similarities.argmax().item()
        score = similarities[best_match_idx].item()
        
        return best_match_idx, score

    def get_frame_at_timestamp(self, video_path, timestamp_sec):
        """
        Extracts a frame at a specific timestamp for analysis.
        """
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(timestamp_sec * fps))
        ret, frame = cap.read()
        cap.release()
        return frame if ret else None
