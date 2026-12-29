import React from 'react';
import { useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import TrackList from '../components/TrackList';
import { Button } from '../components/ui/button';

const ArtistDetail = () => {
  const { id } = useParams();
  const { artists, getSongById, playSong, getCoverUrl } = useMusicContext();

  const artist = artists.find((art) => art.id === id);

  if (!artist) {
    return (
      <div className="flex-1 bg-black text-white flex items-center justify-center">
        <p className="text-xl text-zinc-400">Artista não encontrado</p>
      </div>
    );
  }

  const artistSongs = artist.songs.map((songId) => getSongById(songId)).filter(Boolean);

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      {/* Header */}
      <div className="bg-gradient-to-b from-blue-900/60 to-zinc-900/20 p-8">
        <div className="flex items-end gap-6">
          <img
            src={getCoverUrl(artist.coverArt)}
            alt={artist.name}
            className="w-56 h-56 rounded-full shadow-2xl object-cover"
          />
          <div className="flex-1">
            <p className="text-sm font-semibold mb-2">ARTISTA</p>
            <h1 className="text-7xl font-bold mb-6">{artist.name}</h1>
            <p className="text-zinc-400">{artistSongs.length} músicas</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-gradient-to-b from-zinc-900/40 to-black px-8 py-6 flex items-center gap-8">
        <Button
          onClick={() => artistSongs.length > 0 && playSong(artistSongs[0], artistSongs)}
          className="bg-green-600 hover:bg-green-700 rounded-full w-14 h-14 p-0"
        >
          <Play className="w-6 h-6 fill-black text-black" />
        </Button>
      </div>

      {/* Popular Songs */}
      <div className="px-8 py-4">
        <h2 className="text-2xl font-bold mb-6">Populares</h2>
        <TrackList tracks={artistSongs} />
      </div>
    </div>
  );
};

export default ArtistDetail;