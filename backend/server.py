import logging
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse
from starlette.middleware.cors import CORSMiddleware

from database import get_db, init_db
from models import (
    Album,
    Artist,
    Playlist,
    PlaylistBulkAdd,
    PlaylistCreate,
    PlaylistUpdate,
    Song,
    SongUpdate,
)
from utils import (
    ALLOWED_AUDIO_EXTENSIONS,
    AUDIO_DIR,
    COVER_DIR,
    MAX_UPLOAD_BYTES,
    delete_file_if_exists,
    ensure_upload_dirs,
    extract_mp3_metadata,
    generate_unique_mp3_filename,
    is_likely_mp3_bytes,
    is_valid_uuid,
    safe_resolve_media_path,
    sanitize_title_from_filename,
)

ROOT_DIR = Path(__file__).resolve().parent
load_dotenv(ROOT_DIR / ".env")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_upload_dirs()
    init_db()
    yield


app = FastAPI(title="Spotifree Local API", version="2.0.0", lifespan=lifespan)
api_router = APIRouter(prefix="/api")

# Restrict CORS to local PC origins (and GitHub Pages UI) by default
_default_origins = "http://localhost:3000,http://127.0.0.1:3000,https://fabioalex87.github.io"
_cors_origins = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


def _row_to_song(row) -> Song:
    return Song(
        id=row["id"],
        title=row["title"],
        artist=row["artist"],
        album=row["album"],
        duration=row["duration"],
        coverArt=row["cover_art"],
        audioFile=row["audio_file"],
        liked=bool(row["liked"]),
        addedDate=row["added_date"],
    )


def _row_to_playlist(conn, row) -> Playlist:
    song_rows = conn.execute(
        "SELECT song_id FROM playlist_songs WHERE playlist_id = ? ORDER BY position ASC",
        (row["id"],),
    ).fetchall()
    return Playlist(
        id=row["id"],
        name=row["name"],
        description=row["description"],
        coverArt=row["cover_art"],
        songs=[s["song_id"] for s in song_rows],
        createdDate=row["created_date"],
    )


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


# ==================== SONG ENDPOINTS ====================


@api_router.post("/songs/upload", response_model=List[Song])
async def upload_songs(
    files: List[UploadFile] = File(...),
    playlist_id: Optional[str] = Form(default=None),
):
    """Upload one or more personal MP3 files (max 50MB each) and optionally add to a playlist."""
    ensure_upload_dirs()

    if playlist_id:
        if not is_valid_uuid(playlist_id):
            raise HTTPException(status_code=400, detail="ID de lista de reprodução inválido")
        with get_db() as conn:
            pl = conn.execute("SELECT id FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
            if not pl:
                raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")

    uploaded_songs: List[Song] = []
    rejected_files: List[str] = []

    for upload in files:
        original_name = upload.filename or "musica.mp3"
        ext = Path(original_name).suffix.lower()
        if ext not in ALLOWED_AUDIO_EXTENSIONS:
            rejected_files.append(f"{original_name} (apenas .mp3)")
            await upload.close()
            continue

        audio_filename = generate_unique_mp3_filename()
        audio_path = AUDIO_DIR / audio_filename
        cover_filename: Optional[str] = None

        try:
            total_bytes = 0
            first_chunk = b""
            with open(audio_path, "wb") as out_file:
                while True:
                    chunk = await upload.read(1024 * 256)
                    if not chunk:
                        break
                    if not first_chunk:
                        first_chunk = chunk[:16]
                    total_bytes += len(chunk)
                    if total_bytes > MAX_UPLOAD_BYTES:
                        raise HTTPException(
                            status_code=413,
                            detail=f"O ficheiro '{original_name}' excede o limite de {MAX_UPLOAD_BYTES // (1024 * 1024)} MB",
                        )
                    out_file.write(chunk)

            if total_bytes == 0 or not is_likely_mp3_bytes(first_chunk):
                raise ValueError("Assinatura MP3 inválida")

            fallback_title = sanitize_title_from_filename(original_name)
            title, artist, album, duration, cover_filename = extract_mp3_metadata(
                audio_path, fallback_title=fallback_title
            )

            song_id = str(uuid.uuid4())
            added_date = datetime.now().strftime("%Y-%m-%d")

            with get_db() as conn:
                conn.execute(
                    """
                    INSERT INTO songs (id, title, artist, album, duration, cover_art, audio_file, liked, added_date)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (song_id, title, artist, album, duration, cover_filename, audio_filename, 0, added_date),
                )

                if playlist_id:
                    pos_row = conn.execute(
                        "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM playlist_songs WHERE playlist_id = ?",
                        (playlist_id,),
                    ).fetchone()
                    conn.execute(
                        "INSERT OR IGNORE INTO playlist_songs (playlist_id, song_id, position) VALUES (?, ?, ?)",
                        (playlist_id, song_id, pos_row["next_pos"]),
                    )
                    if cover_filename:
                        conn.execute(
                            "UPDATE playlists SET cover_art = COALESCE(cover_art, ?) WHERE id = ?",
                            (cover_filename, playlist_id),
                        )

            uploaded_songs.append(
                Song(
                    id=song_id,
                    title=title,
                    artist=artist,
                    album=album,
                    duration=duration,
                    coverArt=cover_filename,
                    audioFile=audio_filename,
                    liked=False,
                    addedDate=added_date,
                )
            )
        except HTTPException:
            delete_file_if_exists(audio_path)
            if cover_filename:
                delete_file_if_exists(COVER_DIR / cover_filename)
            raise
        except ValueError as exc:
            logger.warning("Rejected invalid MP3 upload '%s': %s", original_name, exc)
            delete_file_if_exists(audio_path)
            if cover_filename:
                delete_file_if_exists(COVER_DIR / cover_filename)
            rejected_files.append(f"{original_name} (ficheiro MP3 inválido)")
        finally:
            await upload.close()

    if not uploaded_songs and rejected_files:
        raise HTTPException(
            status_code=400,
            detail=f"Nenhum ficheiro MP3 válido carregado: {', '.join(rejected_files)}",
        )

    return uploaded_songs


@api_router.get("/songs", response_model=List[Song])
async def get_songs():
    """Get all songs"""
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM songs ORDER BY rowid DESC").fetchall()
        return [_row_to_song(row) for row in rows]


@api_router.get("/songs/{song_id}", response_model=Song)
async def get_song(song_id: str):
    """Get a single song"""
    if not is_valid_uuid(song_id):
        raise HTTPException(status_code=404, detail="Música não encontrada")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM songs WHERE id = ?", (song_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Música não encontrada")
        return _row_to_song(row)


@api_router.put("/songs/{song_id}", response_model=Song)
async def update_song(song_id: str, update: SongUpdate):
    """Update song metadata (title, artist, album, liked)"""
    if not is_valid_uuid(song_id):
        raise HTTPException(status_code=404, detail="Música não encontrada")

    updates = update.model_dump(exclude_unset=True)
    with get_db() as conn:
        row = conn.execute("SELECT * FROM songs WHERE id = ?", (song_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Música não encontrada")

        if updates:
            fields = []
            values = []
            for key in ("title", "artist", "album"):
                if key in updates and updates[key] is not None:
                    fields.append(f"{key} = ?")
                    values.append(updates[key].strip())
            if "liked" in updates and updates["liked"] is not None:
                fields.append("liked = ?")
                values.append(1 if updates["liked"] else 0)

            if fields:
                values.append(song_id)
                conn.execute(f"UPDATE songs SET {', '.join(fields)} WHERE id = ?", tuple(values))

        updated_row = conn.execute("SELECT * FROM songs WHERE id = ?", (song_id,)).fetchone()
        return _row_to_song(updated_row)


@api_router.put("/songs/{song_id}/like")
async def toggle_like(song_id: str):
    """Toggle like status of a song"""
    if not is_valid_uuid(song_id):
        raise HTTPException(status_code=404, detail="Música não encontrada")
    with get_db() as conn:
        row = conn.execute("SELECT liked FROM songs WHERE id = ?", (song_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Música não encontrada")
        new_liked = 0 if row["liked"] else 1
        conn.execute("UPDATE songs SET liked = ? WHERE id = ?", (new_liked, song_id))
        return {"liked": bool(new_liked)}


@api_router.delete("/songs/{song_id}")
async def delete_song(song_id: str):
    """Delete a song and its local audio/cover files"""
    if not is_valid_uuid(song_id):
        raise HTTPException(status_code=404, detail="Música não encontrada")
    with get_db() as conn:
        row = conn.execute("SELECT audio_file, cover_art FROM songs WHERE id = ?", (song_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Música não encontrada")
        conn.execute("DELETE FROM songs WHERE id = ?", (song_id,))

    audio_path = safe_resolve_media_path(AUDIO_DIR, row["audio_file"])
    delete_file_if_exists(audio_path)

    if row["cover_art"]:
        cover_path = safe_resolve_media_path(COVER_DIR, row["cover_art"])
        delete_file_if_exists(cover_path)

    return {"message": "Música eliminada com sucesso"}


# ==================== PLAYLIST ENDPOINTS ====================


@api_router.post("/playlists", response_model=Playlist)
async def create_playlist(playlist: PlaylistCreate):
    """Create a new playlist"""
    playlist_id = str(uuid.uuid4())
    created_date = datetime.now().strftime("%Y-%m-%d")
    name = playlist.name.strip()
    description = (playlist.description or "").strip()

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO playlists (id, name, description, cover_art, created_date)
            VALUES (?, ?, ?, NULL, ?)
            """,
            (playlist_id, name, description, created_date),
        )
        row = conn.execute("SELECT * FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
        return _row_to_playlist(conn, row)


@api_router.get("/playlists", response_model=List[Playlist])
async def get_playlists():
    """Get all playlists"""
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM playlists ORDER BY rowid DESC").fetchall()
        return [_row_to_playlist(conn, row) for row in rows]


@api_router.get("/playlists/{playlist_id}", response_model=Playlist)
async def get_playlist(playlist_id: str):
    """Get a single playlist with its songs"""
    if not is_valid_uuid(playlist_id):
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
        return _row_to_playlist(conn, row)


@api_router.put("/playlists/{playlist_id}", response_model=Playlist)
async def update_playlist(playlist_id: str, update: PlaylistUpdate):
    """Update playlist details"""
    if not is_valid_uuid(playlist_id):
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    updates = update.model_dump(exclude_unset=True)

    with get_db() as conn:
        row = conn.execute("SELECT * FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")

        fields = []
        values = []
        if "name" in updates and updates["name"] is not None:
            fields.append("name = ?")
            values.append(updates["name"].strip())
        if "description" in updates and updates["description"] is not None:
            fields.append("description = ?")
            values.append(updates["description"].strip())

        if fields:
            values.append(playlist_id)
            conn.execute(f"UPDATE playlists SET {', '.join(fields)} WHERE id = ?", tuple(values))

        updated_row = conn.execute("SELECT * FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
        return _row_to_playlist(conn, updated_row)


@api_router.delete("/playlists/{playlist_id}")
async def delete_playlist(playlist_id: str):
    """Delete a playlist"""
    if not is_valid_uuid(playlist_id):
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    with get_db() as conn:
        cur = conn.execute("DELETE FROM playlists WHERE id = ?", (playlist_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    return {"message": "Lista de reprodução eliminada com sucesso"}


@api_router.post("/playlists/{playlist_id}/songs/bulk")
async def add_songs_to_playlist_bulk(playlist_id: str, payload: PlaylistBulkAdd):
    """Add multiple songs to a playlist in one request"""
    if not is_valid_uuid(playlist_id):
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")

    added_count = 0
    with get_db() as conn:
        pl = conn.execute("SELECT id, cover_art FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
        if not pl:
            raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")

        pos_row = conn.execute(
            "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM playlist_songs WHERE playlist_id = ?",
            (playlist_id,),
        ).fetchone()
        next_pos = pos_row["next_pos"]
        first_cover = pl["cover_art"]

        for song_id in payload.song_ids:
            if not is_valid_uuid(song_id):
                continue
            song = conn.execute("SELECT id, cover_art FROM songs WHERE id = ?", (song_id,)).fetchone()
            if not song:
                continue
            cur = conn.execute(
                "INSERT OR IGNORE INTO playlist_songs (playlist_id, song_id, position) VALUES (?, ?, ?)",
                (playlist_id, song_id, next_pos),
            )
            if cur.rowcount > 0:
                next_pos += 1
                added_count += 1
                if not first_cover and song["cover_art"]:
                    first_cover = song["cover_art"]

        if not pl["cover_art"] and first_cover:
            conn.execute("UPDATE playlists SET cover_art = ? WHERE id = ?", (first_cover, playlist_id))

    return {"message": f"{added_count} música(s) adicionada(s) à lista de reprodução", "added": added_count}


@api_router.post("/playlists/{playlist_id}/songs/{song_id}")
async def add_song_to_playlist(playlist_id: str, song_id: str):
    """Add a song to a playlist"""
    if not is_valid_uuid(playlist_id):
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    if not is_valid_uuid(song_id):
        raise HTTPException(status_code=404, detail="Música não encontrada")

    with get_db() as conn:
        pl = conn.execute("SELECT id, cover_art FROM playlists WHERE id = ?", (playlist_id,)).fetchone()
        if not pl:
            raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")

        song = conn.execute("SELECT id, cover_art FROM songs WHERE id = ?", (song_id,)).fetchone()
        if not song:
            raise HTTPException(status_code=404, detail="Música não encontrada")

        pos_row = conn.execute(
            "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM playlist_songs WHERE playlist_id = ?",
            (playlist_id,),
        ).fetchone()
        conn.execute(
            "INSERT OR IGNORE INTO playlist_songs (playlist_id, song_id, position) VALUES (?, ?, ?)",
            (playlist_id, song_id, pos_row["next_pos"]),
        )

        if not pl["cover_art"] and song["cover_art"]:
            conn.execute("UPDATE playlists SET cover_art = ? WHERE id = ?", (song["cover_art"], playlist_id))

    return {"message": "Música adicionada à lista de reprodução"}


@api_router.delete("/playlists/{playlist_id}/songs/{song_id}")
async def remove_song_from_playlist(playlist_id: str, song_id: str):
    """Remove a song from a playlist"""
    if not is_valid_uuid(playlist_id) or not is_valid_uuid(song_id):
        raise HTTPException(status_code=404, detail="Lista de reprodução ou música não encontrada")
    with get_db() as conn:
        conn.execute(
            "DELETE FROM playlist_songs WHERE playlist_id = ? AND song_id = ?",
            (playlist_id, song_id),
        )
    return {"message": "Música removida da lista de reprodução"}


# ==================== ALBUM & ARTIST ENDPOINTS ====================


@api_router.get("/albums", response_model=List[Album])
async def get_albums():
    """Get all albums (auto-generated from songs)"""
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM songs ORDER BY rowid DESC").fetchall()

    albums_dict = {}
    for song in rows:
        album_name = song["album"] or "Álbum Desconhecido"
        if album_name not in albums_dict:
            albums_dict[album_name] = {
                "id": f"alb_{album_name.replace(' ', '_')}",
                "name": album_name,
                "artist": song["artist"] or "Artista Desconhecido",
                "coverArt": song["cover_art"],
                "songs": [],
                "releaseDate": song["added_date"],
            }
        albums_dict[album_name]["songs"].append(song["id"])

    return [Album(**album) for album in albums_dict.values()]


@api_router.get("/albums/{album_id}", response_model=Album)
async def get_album(album_id: str):
    """Get a single album with its songs"""
    albums = await get_albums()
    album = next((a for a in albums if a.id == album_id), None)
    if not album:
        raise HTTPException(status_code=404, detail="Álbum não encontrado")
    return album


@api_router.get("/artists", response_model=List[Artist])
async def get_artists():
    """Get all artists (auto-generated from songs)"""
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM songs ORDER BY rowid DESC").fetchall()

    artists_dict = {}
    for song in rows:
        artist_name = song["artist"] or "Artista Desconhecido"
        if artist_name not in artists_dict:
            artists_dict[artist_name] = {
                "id": f"ar_{artist_name.replace(' ', '_')}",
                "name": artist_name,
                "coverArt": song["cover_art"],
                "songs": [],
            }
        artists_dict[artist_name]["songs"].append(song["id"])

    return [Artist(**artist) for artist in artists_dict.values()]


@api_router.get("/artists/{artist_id}", response_model=Artist)
async def get_artist(artist_id: str):
    """Get a single artist with their songs"""
    artists = await get_artists()
    artist = next((a for a in artists if a.id == artist_id), None)
    if not artist:
        raise HTTPException(status_code=404, detail="Artista não encontrado")
    return artist


# ==================== SEARCH ENDPOINT ====================


@api_router.get("/search")
async def search(q: str = Query(..., min_length=1, max_length=120)):
    """Search across songs, playlists, albums, and artists safely"""
    pattern = f"%{_escape_like(q.strip())}%"
    query_lower = q.strip().lower()

    with get_db() as conn:
        song_rows = conn.execute(
            """
            SELECT * FROM songs
            WHERE title LIKE ? ESCAPE '\\'
               OR artist LIKE ? ESCAPE '\\'
               OR album LIKE ? ESCAPE '\\'
            LIMIT 100
            """,
            (pattern, pattern, pattern),
        ).fetchall()

        playlist_rows = conn.execute(
            """
            SELECT * FROM playlists
            WHERE name LIKE ? ESCAPE '\\'
               OR description LIKE ? ESCAPE '\\'
            LIMIT 100
            """,
            (pattern, pattern),
        ).fetchall()

        songs_res = [_row_to_song(r) for r in song_rows]
        playlists_res = [_row_to_playlist(conn, r) for r in playlist_rows]

    all_albums = await get_albums()
    all_artists = await get_artists()

    filtered_albums = [a for a in all_albums if query_lower in a.name.lower() or query_lower in a.artist.lower()]
    filtered_artists = [a for a in all_artists if query_lower in a.name.lower()]

    return {
        "songs": songs_res,
        "playlists": playlists_res,
        "albums": filtered_albums,
        "artists": filtered_artists,
    }


# ==================== STATIC FILE SERVING ====================


@api_router.get("/audio/{filename}")
async def serve_audio(filename: str):
    """Serve audio files safely (prevents path traversal)"""
    file_path = safe_resolve_media_path(AUDIO_DIR, filename)
    if not file_path or not file_path.exists():
        raise HTTPException(status_code=404, detail="Ficheiro de áudio não encontrado")
    return FileResponse(
        str(file_path),
        media_type="audio/mpeg",
        headers={
            "Accept-Ranges": "bytes",
            "Content-Disposition": f'inline; filename="{file_path.name}"',
        },
    )


@api_router.get("/covers/{filename}")
async def serve_cover(filename: str):
    """Serve cover art images safely (prevents path traversal)"""
    file_path = safe_resolve_media_path(COVER_DIR, filename)
    if not file_path or not file_path.exists():
        raise HTTPException(status_code=404, detail="Imagem de capa não encontrada")
    return FileResponse(str(file_path), media_type="image/jpeg")


# ==================== ROOT & HEALTH ENDPOINTS ====================


@api_router.get("/")
async def root():
    return {"message": "Spotifree Local API - Backend em funcionamento"}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


app.include_router(api_router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=False)
