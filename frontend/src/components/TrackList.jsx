import React, { useState } from 'react';
import {
  Play,
  Pause,
  Heart,
  MoreHorizontal,
  Clock,
  ListPlus,
  Pencil,
  Trash2,
  ListMinus,
  Plus,
} from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';

const TrackList = ({ tracks, showAlbum = true, showDateAdded = false, playlistId = null }) => {
  const {
    currentSong,
    isPlaying,
    playSong,
    togglePlay,
    toggleLike,
    getSongById,
    getCoverUrl,
    playlists,
    addToPlaylist,
    removeFromPlaylist,
    createPlaylist,
    updateSong,
    deleteSong,
  } = useMusicContext();

  const [editingSong, setEditingSong] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editAlbum, setEditAlbum] = useState('');

  const formatDuration = (seconds) => {
    const mins = Math.floor((seconds || 0) / 60);
    const secs = (seconds || 0) % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayTrack = (track) => {
    const song = getSongById(track.id || track._id) || track;
    if (currentSong && currentSong.id === song.id) {
      togglePlay();
    } else {
      playSong(song, tracks);
    }
  };

  const openEditModal = (song) => {
    setEditingSong(song);
    setEditTitle(song.title || '');
    setEditArtist(song.artist || '');
    setEditAlbum(song.album || '');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingSong || !editTitle.trim()) return;
    await updateSong(editingSong.id, {
      title: editTitle.trim(),
      artist: editArtist.trim() || 'Artista Desconhecido',
      album: editAlbum.trim() || 'Álbum Desconhecido',
    });
    setEditingSong(null);
  };

  const handleCreatePlaylistWithSong = async (song) => {
    const newPl = await createPlaylist(`Nova Lista - ${song.title}`, '');
    if (newPl && newPl.id) {
      await addToPlaylist(newPl.id, song.id);
    }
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
          const isCurrent = currentSong && currentSong.id === song.id;

          return (
            <div
              key={track.id}
              onDoubleClick={() => handlePlayTrack(track)}
              className={`grid grid-cols-12 gap-4 px-4 py-3 hover:bg-zinc-800/80 rounded group transition-colors ${
                isCurrent ? 'bg-zinc-800/60' : ''
              }`}
            >
              <div className="col-span-1 flex items-center justify-center">
                <span className={`group-hover:hidden ${isCurrent ? 'text-green-500 font-semibold' : 'text-zinc-400'}`}>
                  {index + 1}
                </span>
                <button
                  onClick={() => handlePlayTrack(track)}
                  className="hidden group-hover:block text-white"
                  title={isCurrent && isPlaying ? 'Pausar' : 'Reproduzir'}
                >
                  {isCurrent && isPlaying ? (
                    <Pause className="w-4 h-4 fill-white" />
                  ) : (
                    <Play className="w-4 h-4 fill-white" />
                  )}
                </button>
              </div>

              <div className="col-span-5 flex items-center gap-3 min-w-0">
                <img
                  src={getCoverUrl(song.coverArt)}
                  alt={song.title}
                  className="w-10 h-10 rounded object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className={`font-medium truncate ${isCurrent ? 'text-green-500' : 'text-white'}`}>
                    {song.title}
                  </p>
                  <p className="text-zinc-400 text-sm truncate">{song.artist}</p>
                </div>
              </div>

              {showAlbum && (
                <div className="col-span-3 flex items-center text-zinc-400 text-sm truncate">
                  {song.album}
                </div>
              )}
              {showDateAdded && (
                <div className="col-span-2 flex items-center text-zinc-400 text-sm">
                  {song.addedDate}
                </div>
              )}

              <div className="col-span-1 flex items-center justify-center">
                <button
                  onClick={() => toggleLike(song.id)}
                  className="text-zinc-400 hover:text-white transition-colors"
                  title={song.liked ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                >
                  <Heart
                    className={`w-4 h-4 ${song.liked ? 'fill-green-600 text-green-600' : ''}`}
                  />
                </button>
              </div>

              <div className="col-span-1 flex items-center justify-center text-zinc-400 text-sm">
                {formatDuration(song.duration)}
              </div>

              <div className="col-span-1 flex items-center justify-center">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="opacity-60 group-hover:opacity-100 text-zinc-400 hover:text-white transition-opacity p-1 rounded"
                      title="Mais opções"
                    >
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-zinc-900 border-zinc-800 text-white w-56">
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger className="focus:bg-zinc-800 cursor-pointer">
                        <ListPlus className="w-4 h-4 mr-2" />
                        Adicionar à Lista
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent className="bg-zinc-900 border-zinc-800 text-white w-52 max-h-64 overflow-y-auto">
                        <DropdownMenuItem
                          onClick={() => handleCreatePlaylistWithSong(song)}
                          className="focus:bg-zinc-800 cursor-pointer text-green-400"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Nova Lista com esta Música
                        </DropdownMenuItem>
                        {playlists.length > 0 && <DropdownMenuSeparator className="bg-zinc-800" />}
                        {playlists.map((pl) => (
                          <DropdownMenuItem
                            key={pl.id}
                            onClick={() => addToPlaylist(pl.id, song.id)}
                            className="focus:bg-zinc-800 cursor-pointer truncate"
                          >
                            {pl.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>

                    <DropdownMenuItem
                      onClick={() => openEditModal(song)}
                      className="focus:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 mr-2" />
                      Editar Informações
                    </DropdownMenuItem>

                    {playlistId && (
                      <DropdownMenuItem
                        onClick={() => removeFromPlaylist(playlistId, song.id)}
                        className="focus:bg-zinc-800 cursor-pointer text-amber-400"
                      >
                        <ListMinus className="w-4 h-4 mr-2" />
                        Remover desta Lista
                      </DropdownMenuItem>
                    )}

                    <DropdownMenuSeparator className="bg-zinc-800" />

                    <DropdownMenuItem
                      onClick={() => deleteSong(song.id)}
                      className="focus:bg-zinc-800 cursor-pointer text-red-400"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Eliminar da Biblioteca
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Song Dialog */}
      <Dialog open={!!editingSong} onOpenChange={(open) => !open && setEditingSong(null)}>
        <DialogContent className="bg-zinc-900 text-white border-zinc-800">
          <DialogHeader>
            <DialogTitle>Editar Informações da Música</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 mt-2">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Título</label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-white"
                required
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Artista</label>
              <Input
                value={editArtist}
                onChange={(e) => setEditArtist(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Álbum</label>
              <Input
                value={editAlbum}
                onChange={(e) => setEditAlbum(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingSong(null)}
                className="text-zinc-300 hover:text-white"
              >
                Cancelar
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Guardar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TrackList;