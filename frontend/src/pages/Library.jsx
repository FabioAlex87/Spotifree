import React, { useState } from 'react';
import { Music2, Play } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import TrackList from '../components/TrackList';

const Library = () => {
  const { songs, playlists, albums, artists, playSong } = useMusicContext();
  const [activeTab, setActiveTab] = useState('songs');

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      <div className="p-8">
        <h1 className="text-4xl font-bold mb-8">A Sua Biblioteca</h1>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-zinc-900 mb-8">
            <TabsTrigger value="songs" className="data-[state=active]:bg-zinc-700">
              Músicas ({songs.length})
            </TabsTrigger>
            <TabsTrigger value="playlists" className="data-[state=active]:bg-zinc-700">
              Listas de Reprodução ({playlists.length})
            </TabsTrigger>
            <TabsTrigger value="albums" className="data-[state=active]:bg-zinc-700">
              Álbuns ({albums.length})
            </TabsTrigger>
            <TabsTrigger value="artists" className="data-[state=active]:bg-zinc-700">
              Artistas ({artists.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="songs">
            <div className="mb-4">
              <Button
                onClick={() => document.getElementById('file-upload').click()}
                className="bg-green-600 hover:bg-green-700"
              >
                <Music2 className="w-4 h-4 mr-2" />
                Carregar Músicas
              </Button>
              <input
                id="file-upload"
                type="file"
                accept="audio/mp3,audio/mpeg"
                multiple
                className="hidden"
                onChange={(e) => console.log('Files selected:', e.target.files)}
              />
            </div>
            <TrackList tracks={songs} showDateAdded={true} />
          </TabsContent>

          <TabsContent value="playlists">
            <div className="grid grid-cols-5 gap-6">
              {playlists.map((playlist) => (
                <div
                  key={playlist.id}
                  className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                  onClick={() => window.location.href = `/playlist/${playlist.id}`}
                >
                  <div className="relative mb-4">
                    <img
                      src={playlist.coverArt}
                      alt={playlist.name}
                      className="w-full aspect-square object-cover rounded-md"
                    />
                    <button className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                      <Play className="w-5 h-5 text-black fill-black" />
                    </button>
                  </div>
                  <h3 className="font-semibold truncate">{playlist.name}</h3>
                  <p className="text-sm text-zinc-400 truncate">{playlist.description}</p>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="albums">
            <div className="grid grid-cols-5 gap-6">
              {albums.map((album) => (
                <div
                  key={album.id}
                  className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                  onClick={() => window.location.href = `/album/${album.id}`}
                >
                  <div className="relative mb-4">
                    <img
                      src={album.coverArt}
                      alt={album.name}
                      className="w-full aspect-square object-cover rounded-md"
                    />
                    <button className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                      <Play className="w-5 h-5 text-black fill-black" />
                    </button>
                  </div>
                  <h3 className="font-semibold truncate">{album.name}</h3>
                  <p className="text-sm text-zinc-400 truncate">{album.artist}</p>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="artists">
            <div className="grid grid-cols-5 gap-6">
              {artists.map((artist) => (
                <div
                  key={artist.id}
                  className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                  onClick={() => window.location.href = `/artist/${artist.id}`}
                >
                  <div className="relative mb-4">
                    <img
                      src={artist.coverArt}
                      alt={artist.name}
                      className="w-full aspect-square object-cover rounded-full"
                    />
                    <button className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                      <Play className="w-5 h-5 text-black fill-black" />
                    </button>
                  </div>
                  <h3 className="font-semibold text-center truncate">{artist.name}</h3>
                  <p className="text-sm text-zinc-400 text-center">Artista</p>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Library;