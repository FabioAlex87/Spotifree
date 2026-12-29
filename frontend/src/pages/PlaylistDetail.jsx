import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Plus, Upload, Pencil, Trash2, Search as SearchIcon, Check } from 'lucide-react';
import { useMusicContext } from '../context/MusicContext';
import TrackList from '../components/TrackList';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';

const PlaylistDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    playlists,
    songs,
    playSong,
    getSongById,
    getCoverUrl,
    uploadSongs,
    addSongsBulkToPlaylist,
    updatePlaylist,
    deletePlaylist,
    loading,
  } = useMusicContext();

  const [addSongsOpen, setAddSongsOpen] = useState(false);
  const [selectedSongIds, setSelectedSongIds] = useState([]);
  const [songFilter, setSongFilter] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const uploadInputRef = useRef(null);

  const playlist = playlists.find((pl) => pl.id === id);

  if (!playlist) {
    return (
      <div className="flex-1 bg-black text-white flex items-center justify-center">
        <p className="text-xl text-zinc-400">Lista de reprodução não encontrada</p>
      </div>
    );
  }

  const playlistSongs = playlist.songs.map((songId) => getSongById(songId)).filter(Boolean);
  const playlistSongSet = new Set(playlist.songs);
  const availableSongs = songs.filter(
    (s) =>
      !playlistSongSet.has(s.id) &&
      (s.title.toLowerCase().includes(songFilter.toLowerCase()) ||
        s.artist.toLowerCase().includes(songFilter.toLowerCase()))
  );

  const totalDuration = playlistSongs.reduce((acc, song) => acc + (song.duration || 0), 0);
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours} h ${mins} min`;
    }
    return `${mins} min`;
  };

  const toggleSelectSong = (songId) => {
    setSelectedSongIds((prev) =>
      prev.includes(songId) ? prev.filter((item) => item !== songId) : [...prev, songId]
    );
  };

  const handleBulkAdd = async () => {
    if (selectedSongIds.length === 0) return;
    await addSongsBulkToPlaylist(playlist.id, selectedSongIds);
    setSelectedSongIds([]);
    setSongFilter('');
    setAddSongsOpen(false);
  };

  const handleUploadToPlaylist = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadSongs(files, playlist.id);
      e.target.value = '';
    }
  };

  const openEditModal = () => {
    setEditName(playlist.name);
    setEditDesc(playlist.description || '');
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    await updatePlaylist(playlist.id, {
      name: editName.trim(),
      description: editDesc.trim(),
    });
    setEditOpen(false);
  };

  const handleDeletePlaylist = async () => {
    await deletePlaylist(playlist.id);
    navigate('/library');
  };

  return (
    <div className="flex-1 bg-gradient-to-b from-zinc-800 to-black text-white overflow-y-auto pb-32">
      {/* Header */}
      <div className="bg-gradient-to-b from-indigo-900/60 to-zinc-900/20 p-8">
        <div className="flex items-end gap-6">
          <img
            src={getCoverUrl(playlist.coverArt)}
            alt={playlist.name}
            className="w-56 h-56 rounded shadow-2xl object-cover"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold mb-2">LISTA DE REPRODUÇÃO</p>
            <h1 className="text-5xl md:text-7xl font-bold mb-4 truncate">{playlist.name}</h1>
            {playlist.description && <p className="text-zinc-300 mb-4">{playlist.description}</p>}
            <div className="flex items-center gap-2 text-sm">
              <span>{playlistSongs.length} músicas</span>
              <span>•</span>
              <span className="text-zinc-400">{formatDuration(totalDuration)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-gradient-to-b from-zinc-900/40 to-black px-8 py-6 flex flex-wrap items-center gap-4">
        <Button
          onClick={() => playlistSongs.length > 0 && playSong(playlistSongs[0], playlistSongs)}
          className="bg-green-600 hover:bg-green-700 rounded-full w-14 h-14 p-0"
          disabled={playlistSongs.length === 0}
          title="Reproduzir lista"
        >
          <Play className="w-6 h-6 fill-black text-black" />
        </Button>

        <Button
          onClick={() => setAddSongsOpen(true)}
          className="bg-zinc-800 hover:bg-zinc-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Músicas
        </Button>

        <Button
          onClick={() => uploadInputRef.current?.click()}
          className="bg-zinc-800 hover:bg-zinc-700 text-white"
          disabled={loading}
        >
          <Upload className="w-4 h-4 mr-2" />
          {loading ? 'A carregar...' : 'Carregar MP3 para esta Lista'}
        </Button>
        <input
          ref={uploadInputRef}
          type="file"
          accept=".mp3,audio/mp3,audio/mpeg"
          multiple
          className="hidden"
          onChange={handleUploadToPlaylist}
        />

        <Button
          onClick={openEditModal}
          variant="ghost"
          className="text-zinc-300 hover:text-white hover:bg-zinc-800"
          title="Editar lista"
        >
          <Pencil className="w-4 h-4 mr-2" />
          Editar
        </Button>

        <Button
          onClick={handleDeletePlaylist}
          variant="ghost"
          className="text-red-400 hover:text-red-300 hover:bg-zinc-800"
          title="Eliminar lista"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Eliminar
        </Button>
      </div>

      {/* Track List */}
      <div className="px-8 py-4">
        {playlistSongs.length > 0 ? (
          <TrackList tracks={playlistSongs} showDateAdded={true} playlistId={playlist.id} />
        ) : (
          <div className="text-center py-12">
            <p className="text-zinc-400 text-lg mb-4">Esta lista de reprodução está vazia</p>
            <Button
              onClick={() => setAddSongsOpen(true)}
              className="bg-green-600 hover:bg-green-700 text-black font-semibold"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Músicas da Biblioteca
            </Button>
          </div>
        )}
      </div>

      {/* Add Existing Songs Modal */}
      <Dialog open={addSongsOpen} onOpenChange={setAddSongsOpen}>
        <DialogContent className="bg-zinc-900 text-white border-zinc-800 max-w-xl">
          <DialogHeader>
            <DialogTitle>Adicionar Músicas a "{playlist.name}"</DialogTitle>
          </DialogHeader>
          <div className="relative mt-2">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <Input
              placeholder="Filtrar por título ou artista..."
              value={songFilter}
              onChange={(e) => setSongFilter(e.target.value)}
              className="pl-9 bg-zinc-800 border-zinc-700 text-white"
            />
          </div>
          <div className="max-h-72 overflow-y-auto space-y-1 mt-2 pr-1">
            {availableSongs.length > 0 ? (
              availableSongs.map((song) => {
                const isSelected = selectedSongIds.includes(song.id);
                return (
                  <div
                    key={song.id}
                    onClick={() => toggleSelectSong(song.id)}
                    className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${
                      isSelected ? 'bg-green-900/40 border border-green-600/60' : 'hover:bg-zinc-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={getCoverUrl(song.coverArt)}
                        alt={song.title}
                        className="w-10 h-10 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{song.title}</p>
                        <p className="text-xs text-zinc-400 truncate">{song.artist}</p>
                      </div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                        isSelected
                          ? 'bg-green-600 border-green-600 text-black'
                          : 'border-zinc-600'
                      }`}
                    >
                      {isSelected && <Check className="w-4 h-4" />}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center text-zinc-400 py-8 text-sm">
                {songs.length === 0
                  ? 'Ainda não tem músicas na biblioteca.'
                  : 'Todas as músicas correspondentes já estão nesta lista.'}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAddSongsOpen(false)} className="text-zinc-300">
              Cancelar
            </Button>
            <Button
              onClick={handleBulkAdd}
              disabled={selectedSongIds.length === 0}
              className="bg-green-600 hover:bg-green-700 text-black font-semibold"
            >
              Adicionar ({selectedSongIds.length})
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Playlist Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-zinc-900 text-white border-zinc-800">
          <DialogHeader>
            <DialogTitle>Editar Lista de Reprodução</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 mt-2">
            <Input
              placeholder="Nome da lista"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="bg-zinc-800 border-zinc-700 text-white"
              required
            />
            <Textarea
              placeholder="Descrição (opcional)"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="bg-zinc-800 border-zinc-700 text-white"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700 text-black font-semibold">
                Guardar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PlaylistDetail;