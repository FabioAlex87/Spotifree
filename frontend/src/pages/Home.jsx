import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Upload, Plus } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import { Button } from '../components/ui/button';

const Home = () => {
  const navigate = useNavigate();
  const { songs, playlists, albums, playSong, uploadSongs, loading, getCoverUrl } = useMusicContext();
  const fileInputRef = useRef(null);

  const recentlyPlayed = songs.slice(0, 6);

  const handleQuickUpload = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadSongs(files);
      e.target.value = '';
    }
  };

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      <div className="p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-4xl font-bold">Bem-vindo ao Spotifree</h1>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => fileInputRef.current?.click()}
              className="bg-green-600 hover:bg-green-700 text-black font-semibold"
              disabled={loading}
            >
              <Upload className="w-4 h-4 mr-2" />
              {loading ? 'A carregar...' : 'Adicionar MP3s'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,audio/mp3,audio/mpeg"
              multiple
              className="hidden"
              onChange={handleQuickUpload}
            />
          </div>
        </div>

        {/* Empty State CTA */}
        {songs.length === 0 && (
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-8 mb-12 text-center">
            <h2 className="text-2xl font-bold mb-2">A sua biblioteca local está vazia</h2>
            <p className="text-zinc-400 mb-6">
              Adicione ficheiros MP3 pessoais do seu computador e crie as suas listas de reprodução.
            </p>
            <div className="flex justify-center gap-4">
              <Button
                onClick={() => fileInputRef.current?.click()}
                className="bg-green-600 hover:bg-green-700 text-black font-semibold"
              >
                <Upload className="w-4 h-4 mr-2" />
                Carregar MP3s Agora
              </Button>
              <Button
                onClick={() => navigate('/library')}
                variant="outline"
                className="border-zinc-600 bg-zinc-800 hover:bg-zinc-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ir para a Biblioteca
              </Button>
            </div>
          </div>
        )}

        {/* Recently Played Grid */}
        {recentlyPlayed.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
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
        )}

        {/* Your Playlists */}
        {playlists.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">As Suas Listas de Reprodução</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {playlists.map((playlist) => (
                <div
                  key={playlist.id}
                  className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                  onClick={() => navigate(`/playlist/${playlist.id}`)}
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
                  <p className="text-sm text-zinc-400 line-clamp-2">
                    {playlist.description || `${playlist.songs?.length || 0} músicas`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Albums */}
        {albums.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Álbuns</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {albums.map((album) => (
                <div
                  key={album.id}
                  className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                  onClick={() => navigate(`/album/${album.id}`)}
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
        )}
      </div>
    </div>
  );
};

export default Home;