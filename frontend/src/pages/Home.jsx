import React from 'react';
import { Play } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import TrackList from '../components/TrackList';

const Home = () => {
  const { songs, playlists, albums, playSong, getCoverUrl } = useMusicContext();

  const recentlyPlayed = songs.slice(0, 6);

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      <div className="p-8">
        <h1 className="text-4xl font-bold mb-8">Boa noite</h1>

        {/* Recently Played Grid */}
        <div className="grid grid-cols-3 gap-4 mb-12">
          {recentlyPlayed.map((song) => (
            <div
              key={song.id}
              className="bg-zinc-800/40 hover:bg-zinc-800 rounded flex items-center gap-4 group transition-all cursor-pointer overflow-hidden"
              onClick={() => playSong(song, songs)}
            >
              <img
                src={getCoverUrl(song.coverArt)}
                alt={song.title}
                className="w-20 h-20 object-cover"
              />
              <p className="font-semibold text-base flex-1 truncate">{song.title}</p>
              <button className="opacity-0 group-hover:opacity-100 mr-4 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                <Play className="w-5 h-5 text-black fill-black" />
              </button>
            </div>
          ))}
        </div>

        {/* Your Playlists */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">As Suas Listas de Reprodução</h2>
          </div>
          <div className="grid grid-cols-5 gap-6">
            {playlists.map((playlist) => (
              <div
                key={playlist.id}
                className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                onClick={() => window.location.href = `/playlist/${playlist.id}`}
              >
                <div className="relative mb-4">
                  <img
                    src={getCoverUrl(playlist.coverArt)}
                    alt={playlist.name}
                    className="w-full aspect-square object-cover rounded-md shadow-lg"
                  />
                  <button className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                    <Play className="w-5 h-5 text-black fill-black" />
                  </button>
                </div>
                <h3 className="font-semibold mb-2 truncate">{playlist.name}</h3>
                <p className="text-sm text-zinc-400 line-clamp-2">{playlist.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Albums */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Álbuns</h2>
          </div>
          <div className="grid grid-cols-5 gap-6">
            {albums.map((album) => (
              <div
                key={album.id}
                className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                onClick={() => window.location.href = `/album/${album.id}`}
              >
                <div className="relative mb-4">
                  <img
                    src={getCoverUrl(album.coverArt)}
                    alt={album.name}
                    className="w-full aspect-square object-cover rounded-md shadow-lg"
                  />
                  <button className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                    <Play className="w-5 h-5 text-black fill-black" />
                  </button>
                </div>
                <h3 className="font-semibold mb-2 truncate">{album.name}</h3>
                <p className="text-sm text-zinc-400 truncate">{album.artist}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;