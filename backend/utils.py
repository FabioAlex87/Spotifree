import os
import re
import uuid
from io import BytesIO
from pathlib import Path
from typing import Optional, Tuple

from mutagen.id3 import APIC, ID3
from mutagen.mp3 import MP3
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = Path(os.environ.get("SPOTIFREE_UPLOAD_DIR", str(BASE_DIR / "uploads"))).resolve()
AUDIO_DIR = UPLOAD_DIR / "audio"
COVER_DIR = UPLOAD_DIR / "covers"

# Prevent decompression bombs in embedded cover art
Image.MAX_IMAGE_PIXELS = 25_000_000

MAX_UPLOAD_BYTES = int(os.environ.get("MAX_UPLOAD_MB", "50")) * 1024 * 1024
ALLOWED_AUDIO_EXTENSIONS = {".mp3"}
SAFE_FILENAME_RE = re.compile(r"^[a-f0-9-]{36}\.(mp3|jpg|jpeg|png|webp)$", re.IGNORECASE)
SAFE_UUID_RE = re.compile(r"^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$", re.IGNORECASE)


def ensure_upload_dirs() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    COVER_DIR.mkdir(parents=True, exist_ok=True)


def is_valid_uuid(value: str) -> bool:
    return bool(value and SAFE_UUID_RE.match(value))


def safe_resolve_media_path(base_dir: Path, filename: str) -> Optional[Path]:
    """
    Strictly validate filename and resolve inside base_dir to prevent path traversal.
    """
    if not filename or os.path.basename(filename) != filename:
        return None
    if not SAFE_FILENAME_RE.match(filename):
        return None
    resolved_base = base_dir.resolve()
    resolved_target = (resolved_base / filename).resolve()
    if not resolved_target.is_relative_to(resolved_base):
        return None
    return resolved_target


def sanitize_title_from_filename(original_filename: str) -> str:
    stem = Path(original_filename).stem.strip()
    cleaned = re.sub(r"[_]+", " ", stem).strip()
    return cleaned[:200] if cleaned else "Música Sem Título"


def is_likely_mp3_bytes(header: bytes) -> bool:
    """
    Check for ID3v2 tag header or MPEG audio frame sync bits (0xFF 0xE0..0xFF).
    """
    if len(header) < 3:
        return False
    if header.startswith(b"ID3"):
        return True
    if header[0] == 0xFF and (header[1] & 0xE0) == 0xE0:
        return True
    return False


def extract_mp3_metadata(
    file_path: Path, fallback_title: str = "Música Sem Título"
) -> Tuple[str, str, str, int, Optional[str]]:
    """
    Validate MP3 and extract metadata.
    Returns: (title, artist, album, duration_seconds, cover_filename)
    Raises ValueError if the file is not a valid MP3.
    """
    ensure_upload_dirs()
    try:
        audio = MP3(str(file_path))
    except Exception as exc:
        raise ValueError(f"Ficheiro MP3 inválido: {exc}") from exc

    if not getattr(audio, "info", None) or getattr(audio.info, "length", 0) <= 0:
        raise ValueError("Ficheiro MP3 sem duração de áudio válida")

    tags = audio.tags
    title = fallback_title
    artist = "Artista Desconhecido"
    album = "Álbum Desconhecido"

    if tags:
        if "TIT2" in tags and str(tags["TIT2"]).strip():
            title = str(tags["TIT2"]).strip()[:200]
        if "TPE1" in tags and str(tags["TPE1"]).strip():
            artist = str(tags["TPE1"]).strip()[:200]
        if "TALB" in tags and str(tags["TALB"]).strip():
            album = str(tags["TALB"]).strip()[:200]

    duration = max(0, int(audio.info.length))

    cover_filename: Optional[str] = None
    if tags:
        try:
            for tag in tags.values():
                if isinstance(tag, APIC) and getattr(tag, "data", None):
                    img = Image.open(BytesIO(tag.data))
                    img = img.convert("RGB")
                    img.thumbnail((400, 400))
                    cover_filename = f"{uuid.uuid4()}.jpg"
                    cover_path = COVER_DIR / cover_filename
                    img.save(str(cover_path), "JPEG", quality=85)
                    break
        except Exception:
            cover_filename = None

    return title, artist, album, duration, cover_filename


def generate_unique_mp3_filename() -> str:
    return f"{uuid.uuid4()}.mp3"


def delete_file_if_exists(filepath: Optional[Path]) -> None:
    if filepath and filepath.exists() and filepath.is_file():
        try:
            filepath.unlink()
        except OSError:
            pass
