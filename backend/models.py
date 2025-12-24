from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")

class SongBase(BaseModel):
    title: str
    artist: str
    album: str
    duration: int  # in seconds
    coverArt: Optional[str] = None
    audioFile: str
    liked: bool = False
    addedDate: str = Field(default_factory=lambda: datetime.now().strftime('%Y-%m-%d'))

class Song(SongBase):
    id: str = Field(alias="_id")

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class SongCreate(SongBase):
    pass

class SongUpdate(BaseModel):
    title: Optional[str] = None
    artist: Optional[str] = None
    album: Optional[str] = None
    liked: Optional[bool] = None

class PlaylistBase(BaseModel):
    name: str
    description: Optional[str] = ""
    coverArt: Optional[str] = None
    songs: List[str] = []
    createdDate: str = Field(default_factory=lambda: datetime.now().strftime('%Y-%m-%d'))

class Playlist(PlaylistBase):
    id: str = Field(alias="_id")

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}

class PlaylistCreate(BaseModel):
    name: str
    description: Optional[str] = ""

class PlaylistUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class Album(BaseModel):
    id: str
    name: str
    artist: str
    coverArt: Optional[str] = None
    songs: List[str] = []
    releaseDate: Optional[str] = None

class Artist(BaseModel):
    id: str
    name: str
    coverArt: Optional[str] = None
    songs: List[str] = []
