import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Library, Plus, Heart, Music, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';

const Sidebar = () => {
  const location = useLocation();
  const { playlists, createPlaylist } = useMusicContext();
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDesc, setPlaylistDesc] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleCreatePlaylist = () => {
    if (playlistName.trim()) {
      createPlaylist(playlistName, playlistDesc);
      setPlaylistName('');
      setPlaylistDesc('');
      setDialogOpen(false);
    }
  };

  return (
    <div className="w-64 bg-black text-white h-full flex flex-col">
      {/* Logo */}
      <div className="p-6">
        <Music className="w-8 h-8" />
      </div>

      {/* Main Navigation */}
      <nav className="px-3 space-y-2">
        <Link
          to="/"
          className={`flex items-center gap-4 px-3 py-2 rounded-md transition-colors ${
            isActive('/') ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Home className="w-6 h-6" />
          <span className="font-semibold">Início</span>
        </Link>
        <Link
          to="/search"
          className={`flex items-center gap-4 px-3 py-2 rounded-md transition-colors ${
            isActive('/search') ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Search className="w-6 h-6" />
          <span className="font-semibold">Pesquisar</span>
        </Link>
        <Link
          to="/library"
          className={`flex items-center gap-4 px-3 py-2 rounded-md transition-colors ${
            isActive('/library') ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Library className="w-6 h-6" />
          <span className="font-semibold">A Sua Biblioteca</span>
        </Link>
      </nav>

      <div className="mt-6 px-3 space-y-2">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center gap-4 px-3 py-2 text-zinc-400 hover:text-white transition-colors w-full">
              <Plus className="w-6 h-6" />
              <span className="font-semibold">Criar Lista de Reprodução</span>
            </button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 text-white border-zinc-800">
            <DialogHeader>
              <DialogTitle>Criar Nova Lista de Reprodução</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <Input
                placeholder="Nome da lista de reprodução"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-white"
              />
              <Textarea
                placeholder="Descrição (opcional)"
                value={playlistDesc}
                onChange={(e) => setPlaylistDesc(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-white"
              />
              <Button onClick={handleCreatePlaylist} className="w-full bg-green-600 hover:bg-green-700">
                Criar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Link
          to="/liked"
          className={`flex items-center gap-4 px-3 py-2 rounded-md transition-colors ${
            isActive('/liked') ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Heart className="w-6 h-6 fill-purple-600 text-purple-600" />
          <span className="font-semibold">Músicas Favoritas</span>
        </Link>
      </div>

      {/* Playlists */}
      <div className="mt-4 px-3 flex-1 overflow-y-auto">
        <div className="space-y-2">
          {playlists.map((playlist) => (
            <Link
              key={playlist.id}
              to={`/playlist/${playlist.id}`}
              className={`block px-3 py-2 rounded-md transition-colors ${
                isActive(`/playlist/${playlist.id}`)
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {playlist.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;