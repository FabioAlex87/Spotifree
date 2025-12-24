import React from 'react';
import { useParams } from 'react-router-dom';
import { Play, Heart, MoreHorizontal } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import TrackList from '../components/TrackList';
import { Button } from '../components/ui/button';

const PlaylistDetail = () => {
  const { id } = useParams();
  const { playlists, songs, playSong, getSongById } = useMusicContext();

  const playlist = playlists.find((pl) => pl.id === id);

  if (!playlist) {
    return (
      <div className="flex-1 bg-black text-white flex items-center justify-center">
        <p className="text-xl text-zinc-400">Lista de reprodução não encontrada</p>
      </div>
    );
  }

  const playlistSongs = playlist.songs
    .map((songId) => getSongById(songId))
    .filter(Boolean);

  const totalDuration = playlistSongs.reduce((acc, song) => acc + song.duration, 0);
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours} h ${mins} min`;
    }
    return `${mins} min`;
  };

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      {/* Header */}
      <div className="bg-gradient-to-b from-indigo-900/60 to-zinc-900/20 p-8">
        <div className="flex items-end gap-6">
          <img
            src={playlist.coverArt}
            alt={playlist.name}
            className="w-56 h-56 rounded shadow-2xl object-cover"
          />
          <div className="flex-1">
            <p className="text-sm font-semibold mb-2">LISTA DE REPRODUÇÃO</p>
            <h1 className="text-7xl font-bold mb-6">{playlist.name}</h1>
            <p className="text-zinc-300 mb-4">{playlist.description}</p>
            <div className="flex items-center gap-2 text-sm">
              <span>{playlistSongs.length} músicas</span>
              <span>•</span>
              <span className="text-zinc-400">{formatDuration(totalDuration)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-gradient-to-b from-zinc-900/40 to-black px-8 py-6 flex items-center gap-8">
        <Button
          onClick={() => playlistSongs.length > 0 && playSong(playlistSongs[0], playlistSongs)}
          className="bg-green-600 hover:bg-green-700 rounded-full w-14 h-14 p-0"
          disabled={playlistSongs.length === 0}
        >
          <Play className="w-6 h-6 fill-black text-black" />
        </Button>
        <button className="text-zinc-400 hover:text-white transition-colors">
          <Heart className="w-8 h-8" />
        </button>
        <button className="text-zinc-400 hover:text-white transition-colors">
          <MoreHorizontal className="w-8 h-8" />
        </button>
      </div>

      {/* Track List */}
      <div className="px-8 py-4">
        {playlistSongs.length > 0 ? (
          <TrackList tracks={playlistSongs} showDateAdded={true} />
        ) : (
          <div className="text-center py-12">
            <p className="text-zinc-400 text-lg">Esta lista de reprodução está vazia</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlaylistDetail;