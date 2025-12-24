import os
import shutil
from mutagen.mp3 import MP3
from mutagen.id3 import ID3, APIC
from PIL import Image
from io import BytesIO
import uuid
from typing import Optional, Tuple

UPLOAD_DIR = "/app/backend/uploads"
AUDIO_DIR = os.path.join(UPLOAD_DIR, "audio")
COVER_DIR = os.path.join(UPLOAD_DIR, "covers")

def extract_mp3_metadata(file_path: str) -> Tuple[Optional[str], Optional[str], Optional[str], int, Optional[str]]:
    """
    Extract metadata from MP3 file.
    Returns: (title, artist, album, duration_seconds, cover_filename)
    """
    try:
        audio = MP3(file_path, ID3=ID3)
        
        # Extract basic info
        title = str(audio.get('TIT2', 'Unknown Title'))
        artist = str(audio.get('TPE1', 'Unknown Artist'))
        album = str(audio.get('TALB', 'Unknown Album'))
        duration = int(audio.info.length)
        
        # Extract cover art
        cover_filename = None
        try:
            for tag in audio.tags.values():
                if isinstance(tag, APIC):
                    cover_data = tag.data
                    cover_filename = f"{uuid.uuid4()}.jpg"
                    cover_path = os.path.join(COVER_DIR, cover_filename)
                    
                    # Save and resize cover
                    img = Image.open(BytesIO(cover_data))
                    img = img.convert('RGB')
                    img.thumbnail((300, 300))
                    img.save(cover_path, 'JPEG', quality=85)
                    break
        except Exception as e:
            print(f"Error extracting cover: {e}")
        
        return title, artist, album, duration, cover_filename
    except Exception as e:
        print(f"Error extracting metadata: {e}")
        return "Unknown Title", "Unknown Artist", "Unknown Album", 0, None

def generate_unique_filename(original_filename: str) -> str:
    """
    Generate a unique filename while preserving the extension.
    """
    ext = os.path.splitext(original_filename)[1]
    return f"{uuid.uuid4()}{ext}"

def delete_file_if_exists(filepath: str) -> None:
    """
    Delete a file if it exists.
    """
    if filepath and os.path.exists(filepath):
        try:
            os.remove(filepath)
        except Exception as e:
            print(f"Error deleting file {filepath}: {e}")
