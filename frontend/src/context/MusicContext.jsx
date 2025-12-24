import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MusicContext = createContext();

export const useMusicContext = () => {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error('useMusicContext must be used within MusicProvider');
  }
  return context;
};

export const MusicProvider = ({ children }) => {
  const [songs, setSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off'); // 'off', 'all', 'one'
  const [loading, setLoading] = useState(false);
  const audioRef = useRef(new Audio());

  // Fetch initial data
  useEffect(() => {
    fetchSongs();
    fetchPlaylists();
    fetchAlbums();
    fetchArtists();
  }, []);

  const fetchSongs = async () => {
    try {
      const response = await axios.get(`${API}/songs`);
      // Map _id to id for consistency
      const songsWithId = response.data.map(song => ({
        ...song,
        id: song._id || song.id
      }));
      setSongs(songsWithId);
    } catch (error) {
      console.error('Error fetching songs:', error);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const response = await axios.get(`${API}/playlists`);
      // Map _id to id for consistency
      const playlistsWithId = response.data.map(pl => ({
        ...pl,
        id: pl._id || pl.id
      }));
      setPlaylists(playlistsWithId);
    } catch (error) {
      console.error('Error fetching playlists:', error);
    }
  };

  const fetchAlbums = async () => {
    try {
      const response = await axios.get(`${API}/albums`);
      setAlbums(response.data);
    } catch (error) {
      console.error('Error fetching albums:', error);
    }
  };

  const fetchArtists = async () => {
    try {
      const response = await axios.get(`${API}/artists`);
      setArtists(response.data);
    } catch (error) {
      console.error('Error fetching artists:', error);
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = volume;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => {
      if (repeat === 'one') {
        audio.currentTime = 0;
        audio.play();
      } else {
        playNext();
      }
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [repeat, queue, queueIndex, volume]);

  const playSong = (song, newQueue = null) => {
    console.log('playSong called with song:', song);
    console.log('Song audioFile:', song.audioFile);
    if (newQueue) {
      setQueue(newQueue);
      const index = newQueue.findIndex(s => (s.id || s._id) === (song.id || song._id));
      setQueueIndex(index >= 0 ? index : 0);
    }
    setCurrentSong(song);
    const audioUrl = song.audioFile ? `${API}/audio/${song.audioFile}` : '';
    console.log('Audio URL:', audioUrl);
    audioRef.current.src = audioUrl;
    audioRef.current.play().catch(err => console.log('Play error:', err));
    setIsPlaying(true);
  };

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(err => console.log('Play error:', err));
    }
    setIsPlaying(!isPlaying);
  };

  const playNext = () => {
    if (queue.length === 0) return;
    let nextIndex = queueIndex + 1;
    if (nextIndex >= queue.length) {
      if (repeat === 'all') {
        nextIndex = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    }
    setQueueIndex(nextIndex);
    playSong(queue[nextIndex]);
  };

  const playPrevious = () => {
    if (queue.length === 0) return;
    if (currentTime > 3) {
      audioRef.current.currentTime = 0;
    } else {
      let prevIndex = queueIndex - 1;
      if (prevIndex < 0) prevIndex = queue.length - 1;
      setQueueIndex(prevIndex);
      playSong(queue[prevIndex]);
    }
  };

  const seekTo = (time) => {
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const changeVolume = (newVolume) => {
    audioRef.current.volume = newVolume;
    setVolume(newVolume);
  };

  const toggleShuffle = () => {
    setShuffle(!shuffle);
  };

  const toggleRepeat = () => {
    const modes = ['off', 'all', 'one'];
    const currentIndex = modes.indexOf(repeat);
    const nextIndex = (currentIndex + 1) % modes.length;
    setRepeat(modes[nextIndex]);
  };

  const toggleLike = async (songId) => {
    try {
      const response = await axios.put(`${API}/songs/${songId}/like`);
      setSongs(prevSongs => 
        prevSongs.map(s => 
          s.id === songId ? { ...s, liked: response.data.liked } : s
        )
      );
      // Update current song if it's the one being liked
      if (currentSong && currentSong.id === songId) {
        setCurrentSong({ ...currentSong, liked: response.data.liked });
      }
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const uploadSongs = async (files) => {
    setLoading(true);
    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });

    try {
      await axios.post(`${API}/songs/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await fetchSongs();
      await fetchAlbums();
      await fetchArtists();
    } catch (error) {
      console.error('Error uploading songs:', error);
    } finally {
      setLoading(false);
    }
  };

  const createPlaylist = async (name, description) => {
    try {
      const response = await axios.post(`${API}/playlists`, { name, description });
      await fetchPlaylists();
      return response.data;
    } catch (error) {
      console.error('Error creating playlist:', error);
    }
  };

  const addToPlaylist = async (playlistId, songId) => {
    try {
      await axios.post(`${API}/playlists/${playlistId}/songs/${songId}`);
      await fetchPlaylists();
    } catch (error) {
      console.error('Error adding to playlist:', error);
    }
  };

  const removeFromPlaylist = async (playlistId, songId) => {
    try {
      await axios.delete(`${API}/playlists/${playlistId}/songs/${songId}`);
      await fetchPlaylists();
    } catch (error) {
      console.error('Error removing from playlist:', error);
    }
  };

  const deletePlaylist = async (playlistId) => {
    try {
      await axios.delete(`${API}/playlists/${playlistId}`);
      await fetchPlaylists();
    } catch (error) {
      console.error('Error deleting playlist:', error);
    }
  };

  const getLikedSongs = () => {
    return songs.filter(song => song.liked);
  };

  const getSongById = (id) => {
    return songs.find(song => song.id === id);
  };

  const getCoverUrl = (coverArt) => {
    return coverArt ? `${API}/covers/${coverArt}` : 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop';
  };

  const value = {
    songs,
    playlists,
    artists,
    albums,
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    queue,
    shuffle,
    repeat,
    loading,
    playSong,
    togglePlay,
    playNext,
    playPrevious,
    seekTo,
    changeVolume,
    toggleShuffle,
    toggleRepeat,
    toggleLike,
    uploadSongs,
    createPlaylist,
    addToPlaylist,
    removeFromPlaylist,
    deletePlaylist,
    getLikedSongs,
    getSongById,
    getCoverUrl,
    fetchSongs,
    fetchPlaylists,
    setSongs
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};