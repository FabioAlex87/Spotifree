import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://127.0.0.1:8000';
const API = `${BACKEND_URL}/api`;

const DEFAULT_COVER_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1db954"/>
          <stop offset="100%" stop-color="#191414"/>
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#g)"/>
      <circle cx="150" cy="150" r="56" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="10"/>
      <circle cx="150" cy="150" r="16" fill="rgba(255,255,255,0.85)"/>
    </svg>`
  );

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

  const fetchSongs = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/songs`);
      const songsWithId = response.data.map((song) => ({
        ...song,
        id: song._id || song.id,
      }));
      setSongs(songsWithId);
    } catch (error) {
      console.error('Error fetching songs:', error);
    }
  }, []);

  const fetchPlaylists = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/playlists`);
      const playlistsWithId = response.data.map((pl) => ({
        ...pl,
        id: pl._id || pl.id,
      }));
      setPlaylists(playlistsWithId);
    } catch (error) {
      console.error('Error fetching playlists:', error);
    }
  }, []);

  const fetchAlbums = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/albums`);
      setAlbums(response.data);
    } catch (error) {
      console.error('Error fetching albums:', error);
    }
  }, []);

  const fetchArtists = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/artists`);
      setArtists(response.data);
    } catch (error) {
      console.error('Error fetching artists:', error);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchSongs(), fetchPlaylists(), fetchAlbums(), fetchArtists()]);
  }, [fetchSongs, fetchPlaylists, fetchAlbums, fetchArtists]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const playSong = useCallback((song, newQueue = null) => {
    if (!song) return;
    if (newQueue) {
      setQueue(newQueue);
      const index = newQueue.findIndex((s) => (s.id || s._id) === (song.id || song._id));
      setQueueIndex(index >= 0 ? index : 0);
    }
    setCurrentSong(song);
    const audioUrl = song.audioFile ? `${API}/audio/${song.audioFile}` : '';
    audioRef.current.src = audioUrl;
    audioRef.current.play().catch((err) => {
      console.error('Play error:', err);
      toast.error('Não foi possível reproduzir esta música.');
    });
    setIsPlaying(true);
  }, []);

  const togglePlay = useCallback(() => {
    if (!currentSong) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch((err) => console.error('Play error:', err));
      setIsPlaying(true);
    }
  }, [currentSong, isPlaying]);

  const playNext = useCallback(() => {
    if (queue.length === 0) return;

    let nextIndex;
    if (shuffle && queue.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * queue.length);
      } while (nextIndex === queueIndex);
    } else {
      nextIndex = queueIndex + 1;
      if (nextIndex >= queue.length) {
        if (repeat === 'all') {
          nextIndex = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }
    }

    setQueueIndex(nextIndex);
    playSong(queue[nextIndex]);
  }, [queue, queueIndex, shuffle, repeat, playSong]);

  const playPrevious = useCallback(() => {
    if (queue.length === 0) return;
    if (currentTime > 3) {
      audioRef.current.currentTime = 0;
    } else {
      let prevIndex = queueIndex - 1;
      if (prevIndex < 0) prevIndex = queue.length - 1;
      setQueueIndex(prevIndex);
      playSong(queue[prevIndex]);
    }
  }, [queue, queueIndex, currentTime, playSong]);

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = volume;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => {
      if (repeat === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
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
  }, [repeat, volume, playNext]);

  // Spacebar shortcut for play/pause when not typing
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        if (currentSong) {
          e.preventDefault();
          togglePlay();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSong, togglePlay]);

  const seekTo = (time) => {
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const changeVolume = (newVolume) => {
    audioRef.current.volume = newVolume;
    setVolume(newVolume);
  };

  const toggleShuffle = () => {
    setShuffle((prev) => !prev);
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
      setSongs((prevSongs) =>
        prevSongs.map((s) =>
          s.id === songId ? { ...s, liked: response.data.liked } : s
        )
      );
      if (currentSong && currentSong.id === songId) {
        setCurrentSong({ ...currentSong, liked: response.data.liked });
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error('Erro ao atualizar favoritos.');
    }
  };

  const uploadSongs = async (files, playlistId = null) => {
    const mp3Files = Array.from(files).filter((file) =>
      file.name.toLowerCase().endsWith('.mp3')
    );
    if (mp3Files.length === 0) {
      toast.error('Selecione pelo menos um ficheiro .mp3 válido.');
      return [];
    }

    setLoading(true);
    const formData = new FormData();
    mp3Files.forEach((file) => {
      formData.append('files', file);
    });
    if (playlistId) {
      formData.append('playlist_id', playlistId);
    }

    try {
      const response = await axios.post(`${API}/songs/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshAll();
      toast.success(`${response.data.length} música(s) adicionada(s)!`);
      return response.data;
    } catch (error) {
      const detail = error.response?.data?.detail || 'Erro ao carregar ficheiros MP3.';
      toast.error(detail);
      console.error('Error uploading songs:', error);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const updateSong = async (songId, updates) => {
    try {
      const response = await axios.put(`${API}/songs/${songId}`, updates);
      await refreshAll();
      if (currentSong && currentSong.id === songId) {
        setCurrentSong({ ...currentSong, ...response.data });
      }
      toast.success('Música atualizada!');
      return response.data;
    } catch (error) {
      toast.error('Erro ao atualizar música.');
      console.error('Error updating song:', error);
    }
  };

  const deleteSong = async (songId) => {
    try {
      await axios.delete(`${API}/songs/${songId}`);
      if (currentSong && currentSong.id === songId) {
        audioRef.current.pause();
        audioRef.current.src = '';
        setCurrentSong(null);
        setIsPlaying(false);
      }
      setQueue((prev) => prev.filter((s) => s.id !== songId));
      await refreshAll();
      toast.success('Música eliminada.');
    } catch (error) {
      toast.error('Erro ao eliminar música.');
      console.error('Error deleting song:', error);
    }
  };

  const createPlaylist = async (name, description = '') => {
    try {
      const response = await axios.post(`${API}/playlists`, { name, description });
      await fetchPlaylists();
      toast.success(`Lista "${name}" criada!`);
      return response.data;
    } catch (error) {
      toast.error('Erro ao criar lista de reprodução.');
      console.error('Error creating playlist:', error);
    }
  };

  const updatePlaylist = async (playlistId, updates) => {
    try {
      const response = await axios.put(`${API}/playlists/${playlistId}`, updates);
      await fetchPlaylists();
      toast.success('Lista de reprodução atualizada!');
      return response.data;
    } catch (error) {
      toast.error('Erro ao atualizar lista de reprodução.');
      console.error('Error updating playlist:', error);
    }
  };

  const addToPlaylist = async (playlistId, songId) => {
    try {
      await axios.post(`${API}/playlists/${playlistId}/songs/${songId}`);
      await fetchPlaylists();
      toast.success('Música adicionada à lista!');
    } catch (error) {
      toast.error('Erro ao adicionar música à lista.');
      console.error('Error adding to playlist:', error);
    }
  };

  const addSongsBulkToPlaylist = async (playlistId, songIds) => {
    try {
      const response = await axios.post(`${API}/playlists/${playlistId}/songs/bulk`, {
        song_ids: songIds,
      });
      await fetchPlaylists();
      toast.success(response.data.message || 'Músicas adicionadas!');
    } catch (error) {
      toast.error('Erro ao adicionar músicas à lista.');
      console.error('Error bulk adding to playlist:', error);
    }
  };

  const removeFromPlaylist = async (playlistId, songId) => {
    try {
      await axios.delete(`${API}/playlists/${playlistId}/songs/${songId}`);
      await fetchPlaylists();
      toast.success('Música removida da lista.');
    } catch (error) {
      toast.error('Erro ao remover música da lista.');
      console.error('Error removing from playlist:', error);
    }
  };

  const deletePlaylist = async (playlistId) => {
    try {
      await axios.delete(`${API}/playlists/${playlistId}`);
      await fetchPlaylists();
      toast.success('Lista de reprodução eliminada.');
    } catch (error) {
      toast.error('Erro ao eliminar lista de reprodução.');
      console.error('Error deleting playlist:', error);
    }
  };

  const getLikedSongs = () => songs.filter((song) => song.liked);

  const getSongById = (id) => songs.find((song) => song.id === id);

  const getCoverUrl = (coverArt) => {
    if (!coverArt) return DEFAULT_COVER_SVG;
    if (coverArt.startsWith('http://') || coverArt.startsWith('https://') || coverArt.startsWith('data:')) {
      return coverArt;
    }
    return `${API}/covers/${coverArt}`;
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
    updateSong,
    deleteSong,
    createPlaylist,
    updatePlaylist,
    addToPlaylist,
    addSongsBulkToPlaylist,
    removeFromPlaylist,
    deletePlaylist,
    getLikedSongs,
    getSongById,
    getCoverUrl,
    fetchSongs,
    fetchPlaylists,
    setSongs,
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};