from fastapi import FastAPI, APIRouter, File, UploadFile, HTTPException, Form
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
from bson import ObjectId
import shutil
from models import Song, SongCreate, SongUpdate, Playlist, PlaylistCreate, PlaylistUpdate, Album, Artist
from utils import extract_mp3_metadata, generate_unique_filename, delete_file_if_exists, AUDIO_DIR, COVER_DIR

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== SONG ENDPOINTS ====================

@api_router.post("/songs/upload", response_model=List[Song])
async def upload_songs(files: List[UploadFile] = File(...)):
    """Upload one or more MP3 files"""
    uploaded_songs = []
    
    for file in files:
        if not file.filename.endswith(('.mp3', '.MP3')):
            continue
        
        # Generate unique filename
        audio_filename = generate_unique_filename(file.filename)
        audio_path = os.path.join(AUDIO_DIR, audio_filename)
        
        # Save audio file
        with open(audio_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Extract metadata
        title, artist, album, duration, cover_filename = extract_mp3_metadata(audio_path)
        
        # Create song document
        song_data = {
            "title": title,
            "artist": artist,
            "album": album,
            "duration": duration,
            "coverArt": cover_filename,
            "audioFile": audio_filename,
            "liked": False,
            "addedDate": SongCreate(
                title=title, 
                artist=artist, 
                album=album, 
                duration=duration, 
                audioFile=audio_filename
            ).addedDate
        }
        
        result = await db.songs.insert_one(song_data)
        song_data["_id"] = str(result.inserted_id)
        song_data["id"] = str(result.inserted_id)
        uploaded_songs.append(Song(**song_data))
    
    return uploaded_songs

@api_router.get("/songs", response_model=List[Song])
async def get_songs():
    """Get all songs"""
    songs = await db.songs.find().to_list(1000)
    return [Song(**{**song, "_id": str(song["_id"]), "id": str(song["_id"])}) for song in songs]

@api_router.get("/songs/{song_id}", response_model=Song)
async def get_song(song_id: str):
    """Get a single song"""
    song = await db.songs.find_one({"_id": ObjectId(song_id)})
    if not song:
        raise HTTPException(status_code=404, detail="Música não encontrada")
    return Song(**{**song, "_id": str(song["_id"]), "id": str(song["_id"])})

@api_router.put("/songs/{song_id}/like")
async def toggle_like(song_id: str):
    """Toggle like status of a song"""
    song = await db.songs.find_one({"_id": ObjectId(song_id)})
    if not song:
        raise HTTPException(status_code=404, detail="Música não encontrada")
    
    new_liked_status = not song.get("liked", False)
    await db.songs.update_one(
        {"_id": ObjectId(song_id)},
        {"$set": {"liked": new_liked_status}}
    )
    return {"liked": new_liked_status}

@api_router.delete("/songs/{song_id}")
async def delete_song(song_id: str):
    """Delete a song"""
    song = await db.songs.find_one({"_id": ObjectId(song_id)})
    if not song:
        raise HTTPException(status_code=404, detail="Música não encontrada")
    
    # Delete files
    audio_path = os.path.join(AUDIO_DIR, song["audioFile"])
    delete_file_if_exists(audio_path)
    
    if song.get("coverArt"):
        cover_path = os.path.join(COVER_DIR, song["coverArt"])
        delete_file_if_exists(cover_path)
    
    # Remove from playlists
    await db.playlists.update_many(
        {},
        {"$pull": {"songs": song_id}}
    )
    
    # Delete from database
    await db.songs.delete_one({"_id": ObjectId(song_id)})
    
    return {"message": "Música eliminada com sucesso"}

# ==================== PLAYLIST ENDPOINTS ====================

@api_router.post("/playlists", response_model=Playlist)
async def create_playlist(playlist: PlaylistCreate):
    """Create a new playlist"""
    playlist_data = playlist.dict()
    playlist_data["songs"] = []
    playlist_data["coverArt"] = None
    
    # Use first song's cover as playlist cover if available
    from datetime import datetime
    playlist_data["createdDate"] = datetime.now().strftime('%Y-%m-%d')
    
    result = await db.playlists.insert_one(playlist_data)
    playlist_data["_id"] = str(result.inserted_id)
    playlist_data["id"] = str(result.inserted_id)
    return Playlist(**playlist_data)

@api_router.get("/playlists", response_model=List[Playlist])
async def get_playlists():
    """Get all playlists"""
    playlists = await db.playlists.find().to_list(1000)
    return [Playlist(**{**pl, "_id": str(pl["_id"]), "id": str(pl["_id"])}) for pl in playlists]

@api_router.get("/playlists/{playlist_id}", response_model=Playlist)
async def get_playlist(playlist_id: str):
    """Get a single playlist with its songs"""
    playlist = await db.playlists.find_one({"_id": ObjectId(playlist_id)})
    if not playlist:
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    return Playlist(**{**playlist, "_id": str(playlist["_id"]), "id": str(playlist["_id"])})

@api_router.put("/playlists/{playlist_id}", response_model=Playlist)
async def update_playlist(playlist_id: str, update: PlaylistUpdate):
    """Update playlist details"""
    playlist = await db.playlists.find_one({"_id": ObjectId(playlist_id)})
    if not playlist:
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    
    if update_data:
        await db.playlists.update_one(
            {"_id": ObjectId(playlist_id)},
            {"$set": update_data}
        )
    
    updated_playlist = await db.playlists.find_one({"_id": ObjectId(playlist_id)})
    return Playlist(**{**updated_playlist, "_id": str(updated_playlist["_id"]), "id": str(updated_playlist["_id"])})

@api_router.delete("/playlists/{playlist_id}")
async def delete_playlist(playlist_id: str):
    """Delete a playlist"""
    result = await db.playlists.delete_one({"_id": ObjectId(playlist_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    return {"message": "Lista de reprodução eliminada com sucesso"}

@api_router.post("/playlists/{playlist_id}/songs/{song_id}")
async def add_song_to_playlist(playlist_id: str, song_id: str):
    """Add a song to a playlist"""
    playlist = await db.playlists.find_one({"_id": ObjectId(playlist_id)})
    if not playlist:
        raise HTTPException(status_code=404, detail="Lista de reprodução não encontrada")
    
    song = await db.songs.find_one({"_id": ObjectId(song_id)})
    if not song:
        raise HTTPException(status_code=404, detail="Música não encontrada")
    
    if song_id not in playlist.get("songs", []):
        await db.playlists.update_one(
            {"_id": ObjectId(playlist_id)},
            {"$push": {"songs": song_id}}
        )
        
        # Update playlist cover if it's empty
        if not playlist.get("coverArt") and song.get("coverArt"):
            await db.playlists.update_one(
                {"_id": ObjectId(playlist_id)},
                {"$set": {"coverArt": song["coverArt"]}}
            )
    
    return {"message": "Música adicionada à lista de reprodução"}

@api_router.delete("/playlists/{playlist_id}/songs/{song_id}")
async def remove_song_from_playlist(playlist_id: str, song_id: str):
    """Remove a song from a playlist"""
    await db.playlists.update_one(
        {"_id": ObjectId(playlist_id)},
        {"$pull": {"songs": song_id}}
    )
    return {"message": "Música removida da lista de reprodução"}

# ==================== ALBUM ENDPOINTS ====================

@api_router.get("/albums", response_model=List[Album])
async def get_albums():
    """Get all albums (auto-generated from songs)"""
    songs = await db.songs.find().to_list(1000)
    
    albums_dict = {}
    for song in songs:
        album_name = song.get("album", "Unknown Album")
        if album_name not in albums_dict:
            albums_dict[album_name] = {
                "id": f"alb_{album_name.replace(' ', '_')}",
                "name": album_name,
                "artist": song.get("artist", "Unknown Artist"),
                "coverArt": song.get("coverArt"),
                "songs": [],
                "releaseDate": song.get("addedDate")
            }
        albums_dict[album_name]["songs"].append(str(song["_id"]))
    
    return [Album(**album) for album in albums_dict.values()]

@api_router.get("/albums/{album_id}", response_model=Album)
async def get_album(album_id: str):
    """Get a single album with its songs"""
    albums = await get_albums()
    album = next((a for a in albums if a.id == album_id), None)
    if not album:
        raise HTTPException(status_code=404, detail="Álbum não encontrado")
    return album

# ==================== ARTIST ENDPOINTS ====================

@api_router.get("/artists", response_model=List[Artist])
async def get_artists():
    """Get all artists (auto-generated from songs)"""
    songs = await db.songs.find().to_list(1000)
    
    artists_dict = {}
    for song in songs:
        artist_name = song.get("artist", "Unknown Artist")
        if artist_name not in artists_dict:
            artists_dict[artist_name] = {
                "id": f"ar_{artist_name.replace(' ', '_')}",
                "name": artist_name,
                "coverArt": song.get("coverArt"),
                "songs": []
            }
        artists_dict[artist_name]["songs"].append(str(song["_id"]))
    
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
async def search(q: str):
    """Search across songs, playlists, albums, and artists"""
    query = q.lower()
    
    # Search songs
    songs = await db.songs.find({
        "$or": [
            {"title": {"$regex": query, "$options": "i"}},
            {"artist": {"$regex": query, "$options": "i"}},
            {"album": {"$regex": query, "$options": "i"}}
        ]
    }).to_list(100)
    
    # Search playlists
    playlists = await db.playlists.find({
        "name": {"$regex": query, "$options": "i"}
    }).to_list(100)
    
    # Get all albums and artists for filtering
    all_albums = await get_albums()
    all_artists = await get_artists()
    
    filtered_albums = [a for a in all_albums if query in a.name.lower() or query in a.artist.lower()]
    filtered_artists = [a for a in all_artists if query in a.name.lower()]
    
    return {
        "songs": [Song(**{**s, "_id": str(s["_id"]), "id": str(s["_id"])}) for s in songs],
        "playlists": [Playlist(**{**p, "_id": str(p["_id"]), "id": str(p["_id"])}) for p in playlists],
        "albums": filtered_albums,
        "artists": filtered_artists
    }

# ==================== STATIC FILE SERVING ====================

@api_router.get("/audio/{filename}")
async def serve_audio(filename: str):
    """Serve audio files"""
    file_path = os.path.join(AUDIO_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Ficheiro de áudio não encontrado")
    return FileResponse(
        file_path, 
        media_type="audio/mpeg",
        headers={
            "Accept-Ranges": "bytes",
            "Content-Disposition": f'inline; filename="{filename}"'
        }
    )

@api_router.get("/covers/{filename}")
async def serve_cover(filename: str):
    """Serve cover art images"""
    file_path = os.path.join(COVER_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Imagem de capa não encontrada")
    return FileResponse(file_path, media_type="image/jpeg")

# ==================== ROOT ENDPOINT ====================

@api_router.get("/")
async def root():
    return {"message": "Spotify Clone API - Backend em funcionamento"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
