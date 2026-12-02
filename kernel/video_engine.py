from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import List, Optional
import os
import uuid
import edge_tts
import asyncio
import subprocess
import tempfile
import json
from moviepy.editor import ImageClip, VideoFileClip, AudioFileClip, concatenate_videoclips

router = APIRouter(prefix="/api/video", tags=["video", "engine"])

UPLOAD_DIR = "/tmp/nanoai_video"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class SlideData(BaseModel):
    media_url: str  # local filename returned by upload
    text: str
    voice: str = "es-MX-JorgeNeural"
    duration: Optional[float] = None # Auto if None

class VideoRenderRequest(BaseModel):
    slides: List[SlideData]
    aspect_ratio: str = "9:16"
    subtitles: bool = True

@router.post("/upload-media")
async def upload_media(file: UploadFile = File(...)):
    ext = file.filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(await file.read())
    return {"status": "success", "asset_id": filename, "url": f"/api/video/media/{filename}"}

@router.get("/media/{filename}")
async def get_media(filename: str):
    from fastapi.responses import FileResponse
    return FileResponse(os.path.join(UPLOAD_DIR, filename))

@router.post("/tts")
async def generate_tts(text: str = Form(...), voice: str = Form("es-MX-JorgeNeural")):
    audio_id = str(uuid.uuid4())
    audio_path = os.path.join(UPLOAD_DIR, f"{audio_id}.mp3")
    subtitle_path = os.path.join(UPLOAD_DIR, f"{audio_id}.vtt")
    
    communicate = edge_tts.Communicate(text, voice)
    sub_maker = edge_tts.SubMaker()
    
    with open(audio_path, "wb") as file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                sub_maker.feed(chunk)
                
    with open(subtitle_path, "w", encoding="utf-8") as file:
        file.write(sub_maker.get_srt())

    return {
        "status": "success",
        "audio_url": f"/api/video/media/{audio_id}.mp3",
        "subtitle_url": f"/api/video/media/{audio_id}.vtt"
    }

async def process_video(request: VideoRenderRequest, task_id: str):
    base_output = os.path.join(UPLOAD_DIR, f"{task_id}_base.mp4")
    final_output = os.path.join(UPLOAD_DIR, f"{task_id}.mp4")
    clips = []
    
    overall_srt_content = []
    current_time_offset = 0.0
    
    try:
        w, h = (1080, 1920) if request.aspect_ratio == "9:16" else (1920, 1080)
        
        for slide in request.slides:
            # 1. TTS Generation
            audio_id = str(uuid.uuid4())
            audio_path = os.path.join(UPLOAD_DIR, f"{audio_id}.mp3")
            
            communicate = edge_tts.Communicate(slide.text, slide.voice)
            sub_maker = edge_tts.SubMaker()
            
            with open(audio_path, "wb") as file:
                async for chunk in communicate.stream():
                    if chunk["type"] == "audio":
                        file.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        # Adjust offset inside the loop isn't directly supported by sub_maker without manual parsing,
                        # so we use sub_maker to get local SRT, then offset it manually.
                        sub_maker.feed(chunk)
                        
            # Calculate duration
            audio_clip = AudioFileClip(audio_path)
            duration = slide.duration if slide.duration else audio_clip.duration
            
            # Manual SRT offset parsing
            local_srt = sub_maker.get_srt().strip().split('\n\n')
            for block in local_srt:
                if not block.strip(): continue
                lines = block.split('\n')
                if len(lines) >= 3:
                    # e.g., "00:00:00,000 --> 00:00:01,000\nHello"
                    times = lines[1].split(' --> ')
                    if len(times) == 2:
                        def parse_time(t):
                            hrs, mins, secs = t.split(':')
                            secs, ms = secs.split(',')
                            return int(hrs)*3600 + int(mins)*60 + int(secs) + int(ms)/1000.0
                        def format_time(ms_total):
                            hrs = int(ms_total // 3600)
                            mins = int((ms_total % 3600) // 60)
                            secs = int(ms_total % 60)
                            ms = int((ms_total % 1) * 1000)
                            return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"
                            
                        # adjust
                        start_time = parse_time(times[0]) + current_time_offset
                        end_time = parse_time(times[1]) + current_time_offset
                        
                        modified_block = f"{len(overall_srt_content)+1}\n{format_time(start_time)} --> {format_time(end_time)}\n" + "\n".join(lines[2:])
                        overall_srt_content.append(modified_block)
            
            # 2. Image Clip
            media_path = os.path.join(UPLOAD_DIR, slide.media_url.split('/')[-1])
            is_video = media_path.lower().endswith(('.mp4', '.mov', '.webm'))
            
            if is_video:
                clip = VideoFileClip(media_path)
                # Ensure duration matches TTS if required, or loop it
                if clip.duration < duration:
                    # naive loop (could use vfx.loop)
                    clip = clip.loop(duration=duration)
                else:
                    clip = clip.subclip(0, duration)
            else:
                clip = ImageClip(media_path).set_duration(duration)
            
            # Very basic setup, no native scaling yet
            clip = clip.set_audio(audio_clip)
            clips.append(clip)
            
            current_time_offset += duration
            
        # 3. Assemble base video
        final_video = concatenate_videoclips(clips, method="compose")
        final_video.write_videofile(
            base_output, 
            fps=24,
            codec="libx264",
            audio_codec="aac",
            preset="ultrafast",
            threads=4
        )
        
        final_video.close()
        for c in clips:
            c.close()
            
        # 4. Subtitles Burn-in via FFmpeg
        if request.subtitles and overall_srt_content:
            # write aggregated SRT
            aggregated_srt_path = os.path.join(UPLOAD_DIR, f"{task_id}.srt")
            with open(aggregated_srt_path, "w", encoding="utf-8") as f:
                f.write("\n\n".join(overall_srt_content))
                
            # Run ffmpeg to burn titles with some basic styling
            # ffmpeg -i video.mp4 -vf subtitles=sub.srt:force_style='FontSize=24,PrimaryColour=&H00FFFF&' out.mp4
            # We must escape the path for subtitles filter properly
            sub_path_escaped = aggregated_srt_path.replace("\\", "/").replace(":", "\\\\:")
            
            style = "FontSize=24,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,MarginV=10"
            ffmpeg_cmd = [
                "ffmpeg", "-y", "-i", base_output,
                "-vf", f"subtitles={sub_path_escaped}:force_style={style}",
                "-c:a", "copy",
                final_output
            ]
            
            subprocess.run(ffmpeg_cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            # clean up
            if os.path.exists(base_output):
                os.remove(base_output)
        else:
            # just rename base to final
            os.rename(base_output, final_output)
            
    except Exception as e:
        import traceback
        traceback.print_exc()
        # Fallback error file
        with open(final_output + ".err", "w") as f:
            f.write(str(e))

@router.post("/render")
async def render_video(request: VideoRenderRequest, background_tasks: BackgroundTasks):
    task_id = str(uuid.uuid4())
    background_tasks.add_task(process_video, request, task_id)
    return {
        "status": "processing", 
        "task_id": task_id,
        "poll_url": f"/api/video/status/{task_id}"
    }

@router.get("/status/{task_id}")
async def video_status(task_id: str):
    path = os.path.join(UPLOAD_DIR, f"{task_id}.mp4")
    err_path = os.path.join(UPLOAD_DIR, f"{task_id}.mp4.err")
    
    if os.path.exists(err_path):
        return {"status": "error", "message": "Failed to render video."}
    if os.path.exists(path):
        return {"status": "done", "video_url": f"/api/video/media/{task_id}.mp4"}
        
    return {"status": "processing"}
