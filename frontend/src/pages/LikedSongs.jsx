import React from 'react';
import { Play, Heart } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import TrackList from '../components/TrackList';
import { Button } from '../components/ui/button';

const LikedSongs = () => {
  const { getLikedSongs, playSong } = useMusicContext();
  const likedSongs = getLikedSongs();

  const totalDuration = likedSongs.reduce((acc, song) => acc + song.duration, 0);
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
      <div className="bg-gradient-to-b from-purple-900/80 to-zinc-900/20 p-8">
        <div className="flex items-end gap-6">
          <div className="w-56 h-56 bg-gradient-to-br from-purple-600 to-blue-600 rounded shadow-2xl flex items-center justify-center">
            <Heart className="w-24 h-24 fill-white text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold mb-2">LISTA DE REPRODUÇÃO</p>
            <h1 className="text-7xl font-bold mb-6">Músicas Favoritas</h1>
            <div className="flex items-center gap-2 text-sm">
              <span>{likedSongs.length} músicas</span>
              {likedSongs.length > 0 && (
                <>
                  <span>•</span>
                  <span className="text-zinc-400">{formatDuration(totalDuration)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-gradient-to-b from-zinc-900/40 to-black px-8 py-6 flex items-center gap-8">
        <Button
          onClick={() => likedSongs.length > 0 && playSong(likedSongs[0], likedSongs)}
          className="bg-green-600 hover:bg-green-700 rounded-full w-14 h-14 p-0"
          disabled={likedSongs.length === 0}
        >
          <Play className="w-6 h-6 fill-black text-black" />
        </Button>
      </div>

      {/* Track List */}
      <div className="px-8 py-4">
        {likedSongs.length > 0 ? (
          <TrackList tracks={likedSongs} showDateAdded={true} />
        ) : (
          <div className="text-center py-12">
            <p className="text-zinc-400 text-lg">Ainda não tem músicas favoritas</p>
            <p className="text-zinc-500 text-sm mt-2">As músicas que gostar aparecerão aqui</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LikedSongs;