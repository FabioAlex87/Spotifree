from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class SongBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    artist: str = Field(..., min_length=1, max_length=200)
    album: str = Field(..., min_length=1, max_length=200)
    duration: int = Field(default=0, ge=0)
    coverArt: Optional[str] = None
    audioFile: str
    liked: bool = False
    addedDate: str = Field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d"))


class Song(SongBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str


class SongCreate(SongBase):
    pass


class SongUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    artist: Optional[str] = Field(default=None, min_length=1, max_length=200)
    album: Optional[str] = Field(default=None, min_length=1, max_length=200)
    liked: Optional[bool] = None


class PlaylistBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default="", max_length=500)
    coverArt: Optional[str] = None
    songs: List[str] = Field(default_factory=list)
    createdDate: str = Field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d"))


class Playlist(PlaylistBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str


class PlaylistCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default="", max_length=500)


class PlaylistUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)


class PlaylistBulkAdd(BaseModel):
    song_ids: List[str] = Field(..., min_length=1, max_length=500)


class Album(BaseModel):
    id: str
    name: str
    artist: str
    coverArt: Optional[str] = None
    songs: List[str] = Field(default_factory=list)
    releaseDate: Optional[str] = None


class Artist(BaseModel):
    id: str
    name: str
    coverArt: Optional[str] = None
    songs: List[str] = Field(default_factory=list)
