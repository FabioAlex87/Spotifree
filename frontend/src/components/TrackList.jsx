import React from 'react';
import { Play, Heart, MoreHorizontal, Clock } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';

const TrackList = ({ tracks, showAlbum = true, showDateAdded = false }) => {
  const { playSong, toggleLike, getSongById, getCoverUrl } = useMusicContext();

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayTrack = (track) => {
    console.log('handlePlayTrack called with:', track);
    const song = getSongById(track.id || track._id) || track;
    console.log('Playing song:', song);
    playSong(song, tracks);
  };

  return (
    <div className="text-white">
      {/* Table Header */}
      <div className="grid grid-cols-12 gap-4 px-4 py-2 border-b border-zinc-800 text-zinc-400 text-sm">
        <div className="col-span-1 text-center">#</div>
        <div className="col-span-5">Título</div>
        {showAlbum && <div className="col-span-3">Álbum</div>}
        {showDateAdded && <div className="col-span-2">Data de Adição</div>}
        <div className="col-span-1 flex justify-center">
          <Heart className="w-4 h-4" />
        </div>
        <div className="col-span-1 flex justify-center">
          <Clock className="w-4 h-4" />
        </div>
        <div className="col-span-1"></div>
      </div>

      {/* Tracks */}
      <div>
        {tracks.map((track, index) => {
          const song = getSongById(track.id) || track;
          return (
            <div
              key={track.id}
              className="grid grid-cols-12 gap-4 px-4 py-3 hover:bg-zinc-800 rounded group transition-colors"
            >
              <div className="col-span-1 flex items-center justify-center">
                <span className="group-hover:hidden text-zinc-400">{index + 1}</span>
                <button
                  onClick={() => handlePlayTrack(track)}
                  className="hidden group-hover:block text-white"
                >
                  <Play className="w-4 h-4 fill-white" />
                </button>
              </div>
              <div className="col-span-5 flex items-center gap-3">
                <img
                  src={getCoverUrl(track.coverArt)}
                  alt={track.title}
                  className="w-10 h-10 rounded object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{track.title}</p>
                  <p className="text-zinc-400 text-sm truncate">{track.artist}</p>
                </div>
              </div>
              {showAlbum && (
                <div className="col-span-3 flex items-center text-zinc-400 text-sm truncate">
                  {track.album}
                </div>
              )}
              {showDateAdded && (
                <div className="col-span-2 flex items-center text-zinc-400 text-sm">
                  {track.addedDate}
                </div>
              )}
              <div className="col-span-1 flex items-center justify-center">
                <button
                  onClick={() => toggleLike(track.id)}
                  className="text-zinc-400 hover:text-white transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 ${song.liked ? 'fill-green-600 text-green-600' : ''}`}
                  />
                </button>
              </div>
              <div className="col-span-1 flex items-center justify-center text-zinc-400 text-sm">
                {formatDuration(track.duration)}
              </div>
              <div className="col-span-1 flex items-center justify-center">
                <button className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-white transition-opacity">
                  <MoreHorizontal className="w-5 h-5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TrackList;