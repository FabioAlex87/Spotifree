# Spotify Clone - API Contracts & Implementation Plan

## Current Mock Data (in /app/frontend/src/mock.js)

### Mock Songs (5 sample songs)
- Fields: id, title, artist, album, duration, coverArt, audioUrl, liked, addedDate

### Mock Playlists (3 playlists)
- Fields: id, name, description, coverArt, songs[], createdDate

### Mock Albums (4 albums)
- Fields: id, name, artist, coverArt, songs[], releaseDate

### Mock Artists (3 artists)
- Fields: id, name, coverArt, songs[]

## Backend Implementation Plan

### 1. Database Models (MongoDB)

#### Song Model
```python
{
    "_id": ObjectId,
    "title": str,
    "artist": str,
    "album": str,
    "duration": int,  # in seconds
    "coverArt": str,  # URL or filename
    "audioFile": str,  # filename of MP3
    "liked": bool,
    "addedDate": datetime
}
```

#### Playlist Model
```python
{
    "_id": ObjectId,
    "name": str,
    "description": str,
    "coverArt": str,
    "songs": [ObjectId],  # array of song IDs
    "createdDate": datetime
}
```

### 2. File Storage
- **Location**: `/app/backend/uploads/`
  - `/app/backend/uploads/audio/` - MP3 files
  - `/app/backend/uploads/covers/` - Cover art images
- **Cost**: FREE (local filesystem)
- **Dependencies**: `python-multipart`, `mutagen` (for MP3 metadata extraction)

### 3. API Endpoints

#### Songs
- `POST /api/songs/upload` - Upload MP3 file(s) with metadata extraction
- `GET /api/songs` - Get all songs
- `GET /api/songs/{id}` - Get single song
- `PUT /api/songs/{id}/like` - Toggle like status
- `DELETE /api/songs/{id}` - Delete song
- `GET /api/audio/{filename}` - Serve audio file (static file)
- `GET /api/covers/{filename}` - Serve cover art (static file)

#### Playlists
- `POST /api/playlists` - Create playlist
- `GET /api/playlists` - Get all playlists
- `GET /api/playlists/{id}` - Get single playlist with songs
- `PUT /api/playlists/{id}` - Update playlist (name, description)
- `DELETE /api/playlists/{id}` - Delete playlist
- `POST /api/playlists/{id}/songs` - Add song to playlist
- `DELETE /api/playlists/{id}/songs/{songId}` - Remove song from playlist

#### Albums
- `GET /api/albums` - Get all albums (auto-generated from songs)
- `GET /api/albums/{id}` - Get album with songs

#### Artists
- `GET /api/artists` - Get all artists (auto-generated from songs)
- `GET /api/artists/{id}` - Get artist with songs

#### Search
- `GET /api/search?q={query}` - Search songs, playlists, albums, artists

### 4. MP3 Metadata Extraction
Using `mutagen` library to extract:
- Title
- Artist
- Album
- Duration
- Cover art (if embedded in MP3)

### 5. Frontend Integration Changes

#### MusicContext.jsx
- Remove mock data imports
- Add API calls for all operations:
  - `fetchSongs()` - GET /api/songs
  - `fetchPlaylists()` - GET /api/playlists
  - `uploadSong(file)` - POST /api/songs/upload
  - `createPlaylist()` - POST /api/playlists
  - `toggleLike()` - PUT /api/songs/{id}/like
  - etc.

#### AudioPlayer Component
- Update audioUrl to use: `${BACKEND_URL}/api/audio/{filename}`
- Add proper error handling for missing files

#### Library Page
- Connect file upload to backend API
- Show upload progress
- Handle multiple file uploads

### 6. Required Backend Dependencies
```
mutagen>=1.47.0  # MP3 metadata extraction
aiofiles>=23.2.1  # Async file operations
```

### 7. Implementation Order
1. Create uploads directory structure
2. Add mutagen to requirements.txt and install
3. Create MongoDB models (Song, Playlist)
4. Implement file upload endpoint with metadata extraction
5. Implement CRUD endpoints for songs
6. Implement CRUD endpoints for playlists
7. Add static file serving for audio/covers
8. Implement search endpoint
9. Auto-generate albums/artists from songs
10. Update frontend to use real APIs
11. Test all features

## Key Features
- ✅ Full audio playback controls (play, pause, seek, volume)
- ✅ Create/manage playlists
- ✅ Browse by songs/albums/artists
- ✅ Search functionality
- ✅ Like/unlike songs
- ✅ Queue management
- ✅ Shuffle & repeat modes
- 🔄 MP3 file upload (frontend ready, needs backend)
- 🔄 Metadata extraction from MP3 files
- 🔄 Cover art extraction/upload
- 🔄 Download songs

## No Authentication
Single-user personal library (no login required)
