import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music2, Play, Upload, FolderUp, Plus } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import TrackList from '../components/TrackList';

const Library = () => {
  const navigate = useNavigate();
  const { songs, playlists, albums, artists, uploadSongs, createPlaylist, loading, getCoverUrl } =
    useMusicContext();
  const [activeTab, setActiveTab] = useState('songs');
  const [isDragging, setIsDragging] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDesc, setPlaylistDesc] = useState('');

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadSongs(files);
      e.target.value = '';
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length > 0) {
      await uploadSongs(e.dataTransfer.files);
    }
  };

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    const created = await createPlaylist(playlistName.trim(), playlistDesc.trim());
    setPlaylistName('');
    setPlaylistDesc('');
    setDialogOpen(false);
    if (created?.id) {
      navigate(`/playlist/${created.id}`);
    }
  };

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold">A Sua Biblioteca</h1>
        </div>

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
            {/* Drag & Drop MP3 Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`mb-6 border-2 border-dashed rounded-xl p-6 transition-colors flex flex-col md:flex-row items-center justify-between gap-4 ${
                isDragging
                  ? 'border-green-500 bg-green-950/30'
                  : 'border-zinc-700 bg-zinc-900/40 hover:border-zinc-500'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-600/20 flex items-center justify-center text-green-500">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-base">
                    {isDragging
                      ? 'Largue os ficheiros MP3 aqui!'
                      : 'Adicione os seus MP3 pessoais'}
                  </p>
                  <p className="text-sm text-zinc-400">
                    Arraste ficheiros .mp3 para aqui ou selecione ficheiros/pasta do seu PC
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-green-600 hover:bg-green-700 text-black font-semibold"
                  disabled={loading}
                >
                  <Music2 className="w-4 h-4 mr-2" />
                  {loading ? 'A carregar...' : 'Selecionar MP3s'}
                </Button>
                <Button
                  onClick={() => folderInputRef.current?.click()}
                  variant="outline"
                  className="border-zinc-600 bg-zinc-800 hover:bg-zinc-700 text-white"
                  disabled={loading}
                >
                  <FolderUp className="w-4 h-4 mr-2" />
                  Importar Pasta
                </Button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,audio/mp3,audio/mpeg"
                multiple
                className="hidden"
                onChange={handleFileUpload}
              />
              <input
                ref={folderInputRef}
                type="file"
                accept=".mp3,audio/mp3,audio/mpeg"
                webkitdirectory=""
                directory=""
                multiple
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            {songs.length > 0 ? (
              <TrackList tracks={songs} showDateAdded={true} />
            ) : (
              <div className="text-center py-12 text-zinc-400">
                <Music2 className="w-16 h-16 mx-auto mb-4" />
                <p className="text-xl">Ainda não tem músicas</p>
                <p className="text-sm mt-2">Carregue ficheiros MP3 do seu PC para começar</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="playlists">
            <div className="mb-6 flex justify-end">
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-green-600 hover:bg-green-700 text-black font-semibold">
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Lista de Reprodução
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-zinc-900 text-white border-zinc-800">
                  <DialogHeader>
                    <DialogTitle>Criar Nova Lista de Reprodução</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreatePlaylist} className="space-y-4 mt-4">
                    <Input
                      placeholder="Nome da lista de reprodução"
                      value={playlistName}
                      onChange={(e) => setPlaylistName(e.target.value)}
                      className="bg-zinc-800 border-zinc-700 text-white"
                      required
                    />
                    <Textarea
                      placeholder="Descrição (opcional)"
                      value={playlistDesc}
                      onChange={(e) => setPlaylistDesc(e.target.value)}
                      className="bg-zinc-800 border-zinc-700 text-white"
                    />
                    <Button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-black font-semibold">
                      Criar
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {playlists.length > 0 ? (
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
                        className="w-full aspect-square object-cover rounded-md"
                      />
                      <button className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 bg-green-600 rounded-full p-3 hover:scale-105 transition-all shadow-xl">
                        <Play className="w-5 h-5 text-black fill-black" />
                      </button>
                    </div>
                    <h3 className="font-semibold truncate">{playlist.name}</h3>
                    <p className="text-sm text-zinc-400 truncate">
                      {playlist.description || `${playlist.songs?.length || 0} músicas`}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-zinc-400">
                <p className="text-xl">Ainda não tem listas de reprodução</p>
                <p className="text-sm mt-2">Crie uma nova lista para organizar as suas músicas</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="albums">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {artists.map((artist) => (
                <div
                  key={artist.id}
                  className="bg-zinc-900/40 hover:bg-zinc-800 p-4 rounded-lg transition-all cursor-pointer group"
                  onClick={() => navigate(`/artist/${artist.id}`)}
                >
                  <div className="relative mb-4">
                    <img
                      src={getCoverUrl(artist.coverArt)}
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