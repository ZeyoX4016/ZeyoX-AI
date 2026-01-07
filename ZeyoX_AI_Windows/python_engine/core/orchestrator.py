import os
import torch
import gc
from core.analyzer import VideoAnalyzer
from core.matcher import SemanticMatcher
from core.editor import VideoEditor

class MatchOrchestrator:
    def __init__(self, ffmpeg_bin, analyzer=None, matcher=None):
        self.analyzer = analyzer if analyzer else VideoAnalyzer()
        self.matcher = matcher if matcher else SemanticMatcher()
        self.editor = VideoEditor()
        self.ffmpeg_bin = ffmpeg_bin

    def process_auto_match(self, ref_video, raw_assets_folder, output_path):
        """
        High-Fidelity Workflow:
        1. Analyze Ref: Detect beats and scenes.
        2. Create Edit points: Align scene cuts to nearest beats.
        3. Index Assets: Extract semantic features.
        4. Match & Reuse: Map assets to beats.
        5. Assemble: Replace audio with ref audio and match visual spec.
        """
        # 1. Metadata & Beat Analysis
        info = self.analyzer.get_video_info(ref_video)
        beats_data = self.analyzer.detect_beats(ref_video)
        beats = beats_data['beats']
        
        # 2. Scene Analysis
        scenes = self.analyzer.detect_scenes(ref_video)
        print(f"Detected {len(scenes)} scenes and {len(beats)} beats.")

        # Hybrid Timeline: Beats are the heart, but we need to cover 0.0 to END
        edit_intervals = []
        if len(beats) > 1:
            # 1. Preamble (0 to first beat)
            if beats[0] > 0.1:
                edit_intervals.append({'start': 0.0, 'duration': beats[0]})
            
            # 2. Main beat segments
            for i in range(len(beats) - 1):
                edit_intervals.append({
                    'start': beats[i],
                    'duration': beats[i+1] - beats[i]
                })
            
            # 3. Postamble (last beat to end)
            total_dur = info['duration'] if info else (beats[-1] + 1.0)
            if total_dur > beats[-1] + 0.1:
                edit_intervals.append({
                    'start': beats[-1],
                    'duration': total_dur - beats[-1]
                })
        else:
            # Fallback to scenes if no beats detected
            edit_intervals = scenes

        # 3. Index Raw Assets (Multi-frame vibe)
        output_filename = os.path.basename(output_path)
        asset_files = [os.path.join(raw_assets_folder, f) for f in os.listdir(raw_assets_folder) 
                       if f.lower().endswith(('.mp4', '.mov', '.avi')) 
                       and f != output_filename 
                       and not f.startswith('zeyox_')]
        
        asset_pool = []
        asset_usage_tracker = {path: 0.0 for path in asset_files}
        
        print(f"Indexing {len(asset_files)} assets for semantic 'vibe'...")
        for path in asset_files:
            if os.path.abspath(path) == os.path.abspath(output_path):
                continue
            
            # Sample start and mid for a better average vibe
            a_info = self.analyzer.get_video_info(path)
            a_dur = a_info['duration'] if a_info else 5.0
            
            f1 = self.matcher.get_frame_at_timestamp(path, min(1.0, a_dur * 0.1))
            f2 = self.matcher.get_frame_at_timestamp(path, a_dur * 0.5)
            
            feats = []
            if f1 is not None: feats.append(self.matcher.extract_features(f1))
            if f2 is not None: feats.append(self.matcher.extract_features(f2))
            
            if feats:
                # Ensure we are using CPU tensors for the feature pool
                avg_feat = torch.mean(torch.stack(feats), dim=0).detach().cpu()
                asset_pool.append({'path': path, 'feat': avg_feat, 'duration': a_dur})
            
            # Immediate cleanup after each asset processing
            del f1, f2, feats
            gc.collect()

        if not asset_pool:
            return {"status": "error", "message": "No valid video assets found in folder"}

        asset_features_tensor = torch.cat([f['feat'] for f in asset_pool])

        # 4. Match & Build Edit List
        edit_list = []
        for interval in edit_intervals:
            # Match based on multi-frame vibe from reference
            ref_frames = [
                self.matcher.get_frame_at_timestamp(ref_video, interval['start']),
                self.matcher.get_frame_at_timestamp(ref_video, interval['start'] + interval['duration']*0.5)
            ]
            
            ref_feats = [self.matcher.extract_features(f) for f in ref_frames if f is not None]
            
            if ref_feats:
                ref_vibe = torch.mean(torch.stack(ref_feats), dim=0).detach().cpu()
                idx, _ = self.matcher.match_scenes(ref_vibe, asset_features_tensor)
                match = asset_pool[idx]
                
                path = match['path']
                asset_dur = match['duration']
                
                start_offset = asset_usage_tracker[path]
                if start_offset + interval['duration'] > asset_dur:
                    start_offset = 0.0
                    asset_usage_tracker[path] = 0.0

                edit_list.append({
                    'path': path,
                    'start': start_offset,
                    'duration': interval['duration']
                })
                asset_usage_tracker[path] += interval['duration']
                
                # Cleanup loop variables
                del ref_frames, ref_feats, ref_vibe
                gc.collect()
            else:
                print(f"Skipping interval at {interval['start']}s due to extraction failure")

        # Final cleanup before heavy assembly
        gc.collect()

        # 5. Assemble with Audio Swap and Scaling
        print("Constructing final high-fidelity edit...")
        final_file = self.editor.construct_edit(
            edit_list, 
            output_path, 
            self.ffmpeg_bin,
            audio_source=ref_video,
            target_res=info['resolution'] if info else "1080x1920"
        )
        
        return {
            "status": "success",
            "output": final_file,
            "clips_matched": len(edit_list),
            "vibe_sync": "Beat-Aligned Output"
        }
