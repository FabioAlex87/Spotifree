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
      setSongs(response.data);
    } catch (error) {
      console.error('Error fetching songs:', error);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const response = await axios.get(`${API}/playlists`);
      setPlaylists(response.data);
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
    if (newQueue) {
      setQueue(newQueue);
      const index = newQueue.findIndex(s => s.id === song.id);
      setQueueIndex(index >= 0 ? index : 0);
    }
    setCurrentSong(song);
    const audioUrl = song.audioFile ? `${API}/audio/${song.audioFile}` : '';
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

  const toggleLike = (songId) => {
    setSongs(prevSongs => 
      prevSongs.map(s => 
        s.id === songId ? { ...s, liked: !s.liked } : s
      )
    );
  };

  const createPlaylist = (name, description) => {
    const newPlaylist = {
      id: `pl${Date.now()}`,
      name,
      description,
      coverArt: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
      songs: [],
      createdDate: new Date().toISOString().split('T')[0]
    };
    setPlaylists([...playlists, newPlaylist]);
    return newPlaylist;
  };

  const addToPlaylist = (playlistId, songId) => {
    setPlaylists(prevPlaylists =>
      prevPlaylists.map(pl =>
        pl.id === playlistId && !pl.songs.includes(songId)
          ? { ...pl, songs: [...pl.songs, songId] }
          : pl
      )
    );
  };

  const removeFromPlaylist = (playlistId, songId) => {
    setPlaylists(prevPlaylists =>
      prevPlaylists.map(pl =>
        pl.id === playlistId
          ? { ...pl, songs: pl.songs.filter(id => id !== songId) }
          : pl
      )
    );
  };

  const deletePlaylist = (playlistId) => {
    setPlaylists(prevPlaylists => prevPlaylists.filter(pl => pl.id !== playlistId));
  };

  const getLikedSongs = () => {
    return songs.filter(song => song.liked);
  };

  const getSongById = (id) => {
    return songs.find(song => song.id === id);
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
    playSong,
    togglePlay,
    playNext,
    playPrevious,
    seekTo,
    changeVolume,
    toggleShuffle,
    toggleRepeat,
    toggleLike,
    createPlaylist,
    addToPlaylist,
    removeFromPlaylist,
    deletePlaylist,
    getLikedSongs,
    getSongById,
    setSongs
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};