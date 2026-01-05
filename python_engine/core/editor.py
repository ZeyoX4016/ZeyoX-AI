import ffmpeg
import os


class VideoEditor:
    @staticmethod
    def construct_edit(
        edit_list,
        output_path,
        ffmpeg_bin=None,
        audio_source=None,
        target_res="1080x1920"
    ):
        """
        edit_list: list of dicts { 'path': str, 'start': float, 'duration': float }
        """

        # Add ffmpeg binary to PATH if provided
        if ffmpeg_bin and os.path.exists(ffmpeg_bin):
            os.environ["PATH"] += os.pathsep + os.path.dirname(ffmpeg_bin)

        if not edit_list:
            raise ValueError("Edit list is empty. No clips to assemble.")

        w, h = map(int, target_res.split("x"))
        fps = 25

        print(f"🚀 CONSTRUCTING EDIT | Target: {w}x{h} @ {fps}fps")

        video_streams = []

        # -------------------------
        # Build video streams
        # -------------------------
        for clip in edit_list:
            stream = (
                ffmpeg
                .input(
                    clip["path"],
                    ss=clip["start"],
                    t=clip["duration"]
                )
                .video
            )

            stream = stream.filter("setpts", "PTS-STARTPTS")

            stream = (
                stream
                .filter(
                    "scale",
                    w,
                    h,
                    force_original_aspect_ratio="increase"
                )
                .filter("crop", w, h)
            )

            stream = stream.filter("fps", fps=fps)

            # Force standard SDR format - skip zscale to avoid filter issues
            stream = stream.filter("format", "yuv420p")

            video_streams.append(stream)

        # -------------------------
        # Concatenate video
        # -------------------------
        v_out = ffmpeg.concat(*video_streams, v=1, a=0).node[0]

        # -------------------------
        # Audio handling
        # -------------------------
        if audio_source:
            total_dur = sum(c["duration"] for c in edit_list)

            a_out = (
                ffmpeg
                .input(audio_source)
                .audio
                .filter("atrim", duration=total_dur)
                .filter("asetpts", "PTS-STARTPTS")
                .filter(
                    "aformat",
                    sample_fmts="fltp",
                    sample_rates=44100,
                    channel_layouts="stereo"
                )
            )

            out = ffmpeg.output(
                v_out,
                a_out,
                output_path,
                vcodec="libx264",
                acodec="aac",
                audio_bitrate="192k",
                pix_fmt="yuv420p",
                profile="high",
                level="4.1",
                vtag="avc1",
                colorspace="bt709",
                color_primaries="bt709",
                color_trc="bt709",
                map_metadata=-1
            )
        else:
            out = ffmpeg.output(
                v_out,
                output_path,
                vcodec="libx264",
                pix_fmt="yuv420p",
                profile="high",
                level="4.1",
                vtag="avc1",
                colorspace="bt709",
                color_primaries="bt709",
                color_trc="bt709",
                map_metadata=-1
            )

        # -------------------------
        # Global flags
        # -------------------------
        out = out.global_args(
            "-shortest",
            "-movflags", "+faststart",
            "-y",
            "-max_muxing_queue_size", "1024"
        )

        # -------------------------
        # Execute
        # -------------------------
        try:
            cmd = out.compile()
            print("🚀 FFMPEG CMD:")
            print(" ".join(cmd))

            # Don't capture stderr - FFmpeg warnings (like Dolby Vision) 
            # would cause false errors even when video is created successfully
            out.run(overwrite_output=True)

            # Verify file was created
            if os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                print(f"✅ GENERATION COMPLETE: {output_path}")
            else:
                raise Exception(f"Output file not created: {output_path}")

        except ffmpeg.Error as e:
            stderr = e.stderr.decode() if e.stderr else "N/A"
            print("❌ FFMPEG ERROR:")
            print(stderr)
            raise

        return output_path

